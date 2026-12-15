import { Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import * as fs from 'fs';
import * as path from 'path';
import * as zlib from 'zlib';
import PDFDocument = require('pdfkit');
import { BuiltReportTable, sanitizeSpreadsheetValue } from './host-reports.service';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

@Injectable()
export class HostReportsExporterService {
  private getFontPaths() {
    const candidates = [
      path.resolve(process.cwd(), 'assets/fonts'),
      path.resolve(process.cwd(), 'apps/api/assets/fonts'),
      path.resolve(__dirname, '../../assets/fonts'),
    ];
    for (const dir of candidates) {
      const latin = path.join(dir, 'NotoSans.ttf');
      const devanagari = path.join(dir, 'NotoSansDevanagari.ttf');
      if (fs.existsSync(latin) && fs.existsSync(devanagari)) {
        return { latin, devanagari };
      }
    }
    return null;
  }

  private sanitizeSheetName(name: string, used: Set<string>): string {
    const cleaned = name.replace(/[\\/*?:[\]]/g, '').trim().slice(0, 28) || 'Report';
    let candidate = cleaned;
    let idx = 2;
    while (used.has(candidate)) {
      candidate = `${cleaned.slice(0, 25)}_${idx++}`;
    }
    used.add(candidate);
    return candidate;
  }

  async generateExcelBuffer(params: {
    tables: BuiltReportTable[];
    eventDisplayTitle: string;
    generatedAt: string;
  }): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Hamara Utsav';
    workbook.created = new Date();
    const usedNames = new Set<string>();

    for (const table of params.tables) {
      const sheet = workbook.addWorksheet(this.sanitizeSheetName(table.sheetName, usedNames), {
        views: [{ state: 'frozen', ySplit: 4 }],
      });

      const colCount = Math.max(1, table.columns.length);
      const lastColLetter = sheet.getColumn(colCount).letter;

      // Title Banner Row 1
      sheet.mergeCells(`A1:${lastColLetter}1`);
      const titleCell = sheet.getCell('A1');
      titleCell.value = `Hamara Utsav — ${params.eventDisplayTitle} | ${table.title}`;
      titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5C1124' } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
      sheet.getRow(1).height = 28;

      // Metadata Row 2
      sheet.mergeCells(`A2:${lastColLetter}2`);
      const metaCell = sheet.getCell('A2');
      const notesSuffix = table.notes?.length ? ` | Note: ${table.notes.join(' ')}` : '';
      metaCell.value = `Generated: ${params.generatedAt} | Records: ${table.rows.length}${notesSuffix}`;
      metaCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF4B5563' } };
      metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFBF7EE' } };
      sheet.getRow(2).height = 20;

      // Row 3 spacer
      sheet.getRow(3).height = 8;

      // Row 4 Header
      const headerRow = sheet.getRow(4);
      headerRow.height = 24;
      table.columns.forEach((col, i) => {
        const cell = headerRow.getCell(i + 1);
        cell.value = col.label;
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7A1C34' } };
        cell.alignment = {
          vertical: 'middle',
          horizontal: col.type === 'number' ? 'right' : 'left',
          wrapText: true,
        };
        cell.border = {
          bottom: { style: 'medium', color: { argb: 'FFD4A54F' } },
        };
      });

      sheet.autoFilter = {
        from: 'A4',
        to: `${lastColLetter}4`,
      };

      // Data Rows
      table.rows.forEach((rowObj, rowIdx) => {
        const excelRow = sheet.getRow(5 + rowIdx);
        let maxLineFactor = 1;
        table.columns.forEach((col, colIdx) => {
          const raw = rowObj[col.key];
          const val = sanitizeSpreadsheetValue(raw);
          const cell = excelRow.getCell(colIdx + 1);
          cell.value = val as ExcelJS.CellValue;
          if (typeof val === 'number') {
            cell.numFmt = '#,##0';
            cell.alignment = { vertical: 'top', horizontal: 'right' };
          } else {
            cell.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
            const strLen = String(val ?? '').length;
            const colWidth = col.width || 20;
            maxLineFactor = Math.max(maxLineFactor, Math.ceil(strLen / Math.max(10, colWidth - 2)));
          }
          cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1F2937' } };
          if (rowIdx % 2 === 1) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF8F5' } };
          }
          cell.border = {
            bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
          };
        });
        excelRow.height = Math.min(84, Math.max(20, maxLineFactor * 15));
      });

      // Totals Row if present
      if (table.totals && table.rows.length > 0) {
        const totalsRowIdx = 5 + table.rows.length;
        const totalsRow = sheet.getRow(totalsRowIdx);
        totalsRow.height = 22;
        table.columns.forEach((col, colIdx) => {
          const cell = totalsRow.getCell(colIdx + 1);
          const totalVal = table.totals?.[col.key];
          if (totalVal !== undefined) {
            cell.value = sanitizeSpreadsheetValue(totalVal) as ExcelJS.CellValue;
          } else if (colIdx === 0) {
            cell.value = 'Totals';
          }
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF5C1124' } };
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3ECE0' } };
          if (typeof cell.value === 'number') {
            cell.numFmt = '#,##0';
            cell.alignment = { vertical: 'middle', horizontal: 'right' };
          } else {
            cell.alignment = { vertical: 'middle', horizontal: 'left' };
          }
          cell.border = {
            top: { style: 'thin', color: { argb: 'FFD4A54F' } },
            bottom: { style: 'double', color: { argb: 'FF5C1124' } },
          };
        });
      }

      // Compute balanced column widths
      table.columns.forEach((col, i) => {
        let maxLen = col.label.length + 4;
        for (const r of table.rows.slice(0, 200)) {
          const len = String(r[col.key] ?? '').length;
          if (len > maxLen) maxLen = len;
        }
        sheet.getColumn(i + 1).width = Math.min(46, Math.max(col.width || 14, maxLen + 2));
      });
    }

    const arrayBuf = await workbook.xlsx.writeBuffer();
    return Buffer.from(arrayBuf);
  }

  async generatePdfBuffer(params: {
    tables: BuiltReportTable[];
    eventDisplayTitle: string;
    generatedAt: string;
  }): Promise<Buffer> {
    const firstTable = params.tables[0];
    const isPortraitOnly =
      params.tables.length === 1 && firstTable?.orientation === 'portrait';
    const fontPaths = this.getFontPaths();

    const doc = new PDFDocument({
      size: 'A4',
      layout: isPortraitOnly ? 'portrait' : 'landscape',
      margins: { top: 44, bottom: 44, left: 36, right: 36 },
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));

    if (fontPaths) {
      doc.registerFont('Latin', fontPaths.latin);
      doc.registerFont('Devanagari', fontPaths.devanagari);
    }

    const pickFont = (text: string): string => {
      if (!fontPaths) return 'Helvetica';
      return DEVANAGARI_REGEX.test(text) ? 'Devanagari' : 'Latin';
    };

    const drawHeaderBanner = (sectionTitle: string, sectionSubtitle: string) => {
      const usableW = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      doc
        .save()
        .rect(doc.page.margins.left, doc.y, usableW, 44)
        .fill('#5C1124');
      doc
        .fillColor('#FBE5A2')
        .font(fontPaths ? 'Latin' : 'Helvetica-Bold')
        .fontSize(9)
        .text('HAMARA UTSAV  |  HOST EVENT REPORT', doc.page.margins.left + 12, doc.y + 8, {
          width: usableW - 24,
        });
      doc
        .fillColor('#FFFFFF')
        .font(pickFont(`${params.eventDisplayTitle} ${sectionTitle}`))
        .fontSize(13)
        .text(`${params.eventDisplayTitle} — ${sectionTitle}`, doc.page.margins.left + 12, doc.y + 2, {
          width: usableW - 24,
        });
      doc.restore();
      doc.y += 50;
      doc
        .fillColor('#4B5563')
        .font(pickFont(sectionSubtitle))
        .fontSize(8.5)
        .text(sectionSubtitle, doc.page.margins.left, doc.y);
      doc.y += 14;
    };

    params.tables.forEach((table, tableIdx) => {
      if (tableIdx > 0) {
        doc.addPage({
          size: 'A4',
          layout: isPortraitOnly ? 'portrait' : 'landscape',
          margins: { top: 44, bottom: 44, left: 36, right: 36 },
        });
      }

      drawHeaderBanner(
        table.title,
        `Generated: ${params.generatedAt}   |   Records: ${table.rows.length}${
          table.notes?.length ? `   |   ${table.notes.join(' ')}` : ''
        }`,
      );

      const usableW = doc.page.width - doc.page.margins.left - doc.page.margins.right;
      // Show up to 10 most important columns in PDF so columns stay readable without overflowing
      const pdfCols = table.columns.slice(0, isPortraitOnly ? 4 : 10);
      const totalDefinedWidth = pdfCols.reduce((sum, c) => sum + (c.width || 18), 0);
      const colWidths = pdfCols.map((c) => ((c.width || 18) / totalDefinedWidth) * usableW);

      const drawTableHeader = () => {
        const yStart = doc.y;
        const headerH = 24;
        doc.save().rect(doc.page.margins.left, yStart, usableW, headerH).fill('#7A1C34').restore();
        let x = doc.page.margins.left;
        pdfCols.forEach((col, i) => {
          doc
            .fillColor('#FFFFFF')
            .font(pickFont(col.label))
            .fontSize(8)
            .text(col.label, x + 4, yStart + 7, {
              width: colWidths[i] - 8,
              ellipsis: true,
              lineBreak: false,
            });
          x += colWidths[i];
        });
        doc.y = yStart + headerH;
      };

      drawTableHeader();

      if (table.rows.length === 0) {
        doc
          .fillColor('#6B7280')
          .font(fontPaths ? 'Latin' : 'Helvetica')
          .fontSize(9)
          .text('No matching records for the selected filters.', doc.page.margins.left + 6, doc.y + 10);
        doc.y += 28;
      } else {
        table.rows.forEach((rowObj, rIdx) => {
          // Estimate row height cleanly before drawing
          let rowH = 18;
          pdfCols.forEach((col, i) => {
            const cellStr = String(rowObj[col.key] ?? '');
            doc.font(pickFont(cellStr)).fontSize(7.5);
            const h = doc.heightOfString(cellStr, { width: Math.max(24, colWidths[i] - 8) });
            if (h + 8 > rowH) rowH = Math.min(60, h + 8);
          });

          if (doc.y + rowH > doc.page.height - doc.page.margins.bottom - 18) {
            doc.addPage({
              size: 'A4',
              layout: isPortraitOnly ? 'portrait' : 'landscape',
              margins: { top: 44, bottom: 44, left: 36, right: 36 },
            });
            drawTableHeader();
          }

          const yRow = doc.y;
          if (rIdx % 2 === 1) {
            doc.save().rect(doc.page.margins.left, yRow, usableW, rowH).fill('#FAF8F5').restore();
          }
          let x = doc.page.margins.left;
          pdfCols.forEach((col, i) => {
            const cellStr = String(rowObj[col.key] ?? '');
            doc
              .fillColor('#1F2937')
              .font(pickFont(cellStr))
              .fontSize(7.5)
              .text(cellStr, x + 4, yRow + 4, {
                width: Math.max(24, colWidths[i] - 8),
                height: rowH - 6,
                ellipsis: true,
              });
            x += colWidths[i];
          });
          doc
            .save()
            .moveTo(doc.page.margins.left, yRow + rowH)
            .lineTo(doc.page.margins.left + usableW, yRow + rowH)
            .lineWidth(0.4)
            .stroke('#E5E7EB')
            .restore();
          doc.y = yRow + rowH;
        });
      }
    });

    // Stamp page numbers across all buffered pages
    const pageRange = doc.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i++) {
      doc.switchToPage(pageRange.start + i);
      const yFoot = doc.page.height - doc.page.margins.bottom + 12;
      doc
        .fillColor('#6B7280')
        .font(fontPaths ? 'Latin' : 'Helvetica')
        .fontSize(8)
        .text(
          `Hamara Utsav  •  Confidential Event Report  •  Page ${i + 1} of ${pageRange.count}`,
          doc.page.margins.left,
          yFoot,
          {
            width: doc.page.width - doc.page.margins.left - doc.page.margins.right,
            align: 'center',
          },
        );
    }

    return new Promise<Buffer>((resolve, reject) => {
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);
      doc.end();
    });
  }

  async generateZipOfCsvs(
    tables: BuiltReportTable[],
    toCsv: (t: BuiltReportTable) => string,
  ): Promise<Buffer> {
    const localParts: Buffer[] = [];
    const centralParts: Buffer[] = [];
    let offset = 0;

    for (const table of tables) {
      const safeName = `${table.sheetName.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'Report'}.csv`;
      const nameBuf = Buffer.from(safeName, 'utf8');
      const rawData = Buffer.from(toCsv(table), 'utf8');
      const compressed = zlib.deflateRawSync(rawData);
      const crc = crc32(rawData);

      const localHeader = Buffer.alloc(30);
      localHeader.writeUInt32LE(0x04034b50, 0);
      localHeader.writeUInt16LE(20, 4);
      localHeader.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
      localHeader.writeUInt16LE(8, 8); // deflate
      localHeader.writeUInt16LE(0, 10);
      localHeader.writeUInt16LE(0, 12);
      localHeader.writeUInt32LE(crc, 14);
      localHeader.writeUInt32LE(compressed.length, 18);
      localHeader.writeUInt32LE(rawData.length, 22);
      localHeader.writeUInt16LE(nameBuf.length, 26);
      localHeader.writeUInt16LE(0, 28);

      const centralHeader = Buffer.alloc(46);
      centralHeader.writeUInt32LE(0x02014b50, 0);
      centralHeader.writeUInt16LE(20, 4);
      centralHeader.writeUInt16LE(20, 6);
      centralHeader.writeUInt16LE(0x0800, 8);
      centralHeader.writeUInt16LE(8, 10);
      centralHeader.writeUInt16LE(0, 12);
      centralHeader.writeUInt16LE(0, 14);
      centralHeader.writeUInt32LE(crc, 16);
      centralHeader.writeUInt32LE(compressed.length, 20);
      centralHeader.writeUInt32LE(rawData.length, 24);
      centralHeader.writeUInt16LE(nameBuf.length, 28);
      centralHeader.writeUInt16LE(0, 30);
      centralHeader.writeUInt16LE(0, 32);
      centralHeader.writeUInt16LE(0, 34);
      centralHeader.writeUInt16LE(0, 36);
      centralHeader.writeUInt32LE(0, 38);
      centralHeader.writeUInt32LE(offset, 42);

      localParts.push(localHeader, nameBuf, compressed);
      centralParts.push(centralHeader, nameBuf);
      offset += localHeader.length + nameBuf.length + compressed.length;
    }

    const centralBuffer = Buffer.concat(centralParts);
    const eocd = Buffer.alloc(22);
    eocd.writeUInt32LE(0x06054b50, 0);
    eocd.writeUInt16LE(0, 4);
    eocd.writeUInt16LE(0, 6);
    eocd.writeUInt16LE(tables.length, 8);
    eocd.writeUInt16LE(tables.length, 10);
    eocd.writeUInt32LE(centralBuffer.length, 12);
    eocd.writeUInt32LE(offset, 16);
    eocd.writeUInt16LE(0, 20);

    return Buffer.concat([...localParts, centralBuffer, eocd]);
  }
}
