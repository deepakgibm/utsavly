'use client';

function resolveTargetRatio(element: HTMLElement, targetWidth?: number): number {
  if (!targetWidth) return 3;
  const rect = element.getBoundingClientRect();
  if (rect.width <= 0) return 3;
  return Math.max(1.5, Math.min(4, targetWidth / rect.width));
}

export async function exportSaveTheDateAsPng(
  element: HTMLElement,
  fileName = 'save-the-date.png',
  targetWidth?: number,
): Promise<void> {
  const { toPng } = await import('html-to-image');
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: resolveTargetRatio(element, targetWidth),
    quality: 1,
  });
  const link = document.createElement('a');
  link.download = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
  link.href = dataUrl;
  link.click();
}

export async function exportSaveTheDateAsJpeg(
  element: HTMLElement,
  fileName = 'save-the-date.jpg',
  targetWidth?: number,
): Promise<void> {
  const { toJpeg } = await import('html-to-image');
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const dataUrl = await toJpeg(element, {
    cacheBust: true,
    pixelRatio: resolveTargetRatio(element, targetWidth),
    quality: 0.95,
    backgroundColor: '#FFFFFF',
  });
  const link = document.createElement('a');
  link.download = /\.(jpg|jpeg)$/i.test(fileName) ? fileName : `${fileName}.jpg`;
  link.href = dataUrl;
  link.click();
}

export async function exportSaveTheDateAsPdf(
  element: HTMLElement,
  fileName = 'save-the-date.pdf',
  targetWidth?: number,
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
    pixelRatio: resolveTargetRatio(element, targetWidth),
    quality: 1,
  });

  const rect = element.getBoundingClientRect();
  const isLandscape = rect.width > rect.height;
  const widthMm = isLandscape ? 210 : 148;
  const heightMm = Math.round((rect.height / Math.max(rect.width, 1)) * widthMm);

  const pdf = new jsPDF({
    orientation: heightMm >= widthMm ? 'portrait' : 'landscape',
    unit: 'mm',
    format: [widthMm, heightMm],
  });
  pdf.addImage(dataUrl, 'PNG', 0, 0, widthMm, heightMm);
  pdf.save(fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`);
}
