import jsQR from 'jsqr';

function scan(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Seu navegador não conseguiu ler a imagem. Cole o link do QR Code.');
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const result = jsQR(image.data, image.width, image.height, { inversionAttempts: 'attemptBoth' });
  return result?.data;
}
function canvasFor(width: number, height: number, scale = 1) {
  const ratio = Math.min(scale, Math.sqrt(4000000 / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * ratio));
  canvas.height = Math.max(1, Math.round(height * ratio));
  return canvas;
}
export async function readQr(file: File, progress: (text: string) => void): Promise<string> {
  if (file.size > 12 * 1024 * 1024) throw new Error('Escolha uma foto ou PDF de até 12 MB.');
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    progress('Preparando o PDF...');
    const pdfjs = await import('pdfjs-dist');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    try {
      const pdf = await task.promise;
      for (let index = 1; index <= Math.min(pdf.numPages, 5); index++) {
        progress(`Procurando o QR Code na página ${index}...`);
        const page = await pdf.getPage(index);
        const base = page.getViewport({ scale: 1 });
        const canvas = canvasFor(base.width, base.height, 2.5);
        const viewport = page.getViewport({ scale: canvas.width / base.width });
        await page.render({ canvas, viewport }).promise;
        const result = scan(canvas);
        page.cleanup(); canvas.width = 0; canvas.height = 0;
        if (result) return result;
      }
    } finally { await task.destroy(); }
    throw new Error('QR Code não encontrado nas primeiras 5 páginas. Envie uma imagem mais próxima do código ou cole o link.');
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Use uma imagem JPG, PNG, WebP ou um PDF.');
  progress('Lendo o QR Code da foto...');
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    if (image.naturalWidth * image.naturalHeight > 60000000) throw new Error('Imagem muito grande. Recorte a área do QR Code e tente novamente.');
    for (const scale of [1, .5]) {
      const canvas = canvasFor(image.naturalWidth, image.naturalHeight, scale);
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      const result = scan(canvas);
      canvas.width = 0; canvas.height = 0;
      if (result) return result;
    }
  } finally { URL.revokeObjectURL(url); }
  throw new Error('Não encontramos um QR Code legível. Fotografe o cupom de frente, com boa luz, ou recorte o código.');
}
