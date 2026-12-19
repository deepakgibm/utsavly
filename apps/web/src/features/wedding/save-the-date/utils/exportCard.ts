'use client';

export async function exportSaveTheDateAsPng(
  element: HTMLElement,
  fileName = 'save-the-date.png',
): Promise<void> {
  const { toPng } = await import('html-to-image');
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 3,
    quality: 1,
  });
  const link = document.createElement('a');
  link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
  link.href = dataUrl;
  link.click();
}

export async function exportSaveTheDateAsPdf(
  element: HTMLElement,
  fileName = 'save-the-date.pdf',
): Promise<void> {
  const [{ toPng }, { jsPDF }] = await Promise.all([
    import('html-to-image'),
    import('jspdf'),
  ]);
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 3,
    quality: 1,
  });

  const rect = element.getBoundingClientRect();
  const widthMm = 148; // A5 portrait standard width
  const heightMm = Math.round((rect.height / Math.max(rect.width, 1)) * widthMm);

  const pdf = new jsPDF({
    orientation: heightMm >= widthMm ? 'portrait' : 'landscape',
    unit: 'mm',
    format: [widthMm, heightMm],
  });
  pdf.addImage(dataUrl, 'PNG', 0, 0, widthMm, heightMm);
  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}
