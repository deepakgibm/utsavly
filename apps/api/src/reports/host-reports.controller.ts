import { Body, Controller, Get, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { SubscriptionsService } from '../subscriptions/subscriptions.module';
import { HostReportExportDto, HostReportPreviewDto } from './dto/host-reports.dto';
import { HostReportsExporterService } from './host-reports-exporter.service';
import { HostReportsService } from './host-reports.service';

@ApiTags('Host Reports & Downloads')
@Controller('reports/host')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class HostReportsController {
  constructor(
    private readonly hostReports: HostReportsService,
    private readonly exporter: HostReportsExporterService,
    private readonly subscriptions: SubscriptionsService,
  ) {}

  @Get('metadata')
  @ApiOperation({
    summary: 'Get authorised events, config flags, summary KPIs, and custom columns for Host Reports',
  })
  metadata(
    @CurrentUser() user: AuthUser,
    @Query('eventId') eventId?: string,
  ) {
    return this.hostReports.getMetadata(user.id, eventId || 'all');
  }

  @Post('preview')
  @ApiOperation({ summary: 'Preview filtered report rows and summary totals before download' })
  preview(@CurrentUser() user: AuthUser, @Body() dto: HostReportPreviewDto) {
    return this.hostReports.previewReport(user.id, dto);
  }

  @Post('export')
  @ApiOperation({ summary: 'Generate and download Excel (.xlsx), PDF (.pdf), or CSV/ZIP report' })
  async exportReport(
    @CurrentUser() user: AuthUser,
    @Body() dto: HostReportExportDto,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    await this.subscriptions.assertCanExportAdvancedReports(user.id, dto.format);
    const result = await this.hostReports.generateReportSnapshotForExport(
      user.id,
      dto,
      dto.format,
      req.ip,
    );

    if (dto.format === 'xlsx') {
      const buffer = await this.exporter.generateExcelBuffer({
        tables: result.tables,
        eventDisplayTitle: result.eventDisplayTitle,
        generatedAt: result.generatedAt,
      });
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${result.baseFilename}.xlsx"`,
      );
      res.send(buffer);
      return;
    }

    if (dto.format === 'pdf') {
      const buffer = await this.exporter.generatePdfBuffer({
        tables: result.tables,
        eventDisplayTitle: result.eventDisplayTitle,
        generatedAt: result.generatedAt,
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${result.baseFilename}.pdf"`,
      );
      res.send(buffer);
      return;
    }

    // CSV format: single table -> CSV file; multiple tables -> ZIP of UTF-8 CSVs
    if (result.tables.length <= 1) {
      const csv = result.tables[0] ? this.hostReports.tableToCsv(result.tables[0]) : '\uFEFF';
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${result.baseFilename}.csv"`,
      );
      res.send(csv);
      return;
    }

    const zipBuffer = await this.exporter.generateZipOfCsvs(
      result.tables,
      (table) => this.hostReports.tableToCsv(table),
    );
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.baseFilename}_CSV_Bundle.zip"`,
    );
    res.send(zipBuffer);
  }
}
