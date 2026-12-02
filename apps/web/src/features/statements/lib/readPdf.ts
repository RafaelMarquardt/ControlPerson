export async function readStatementPdf(file: File, progress: (text: string) => void) {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) throw new Error('Selecione o PDF da fatura exportado pelo banco.');
  if (file.size > 15 * 1024 * 1024) throw new Error('O PDF deve ter até 15 MB.');
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).href;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 40) throw new Error('Importe um PDF com até 40 páginas.');
    const lines: string[] = [];
    for (let index = 1; index <= pdf.numPages; index++) {
      progress(`Lendo página ${index} de ${pdf.numPages}...`);
      const page = await pdf.getPage(index);
      const content = await page.getTextContent();
      const rows: { y: number; words: { x: number; text: string }[] }[] = [];
      for (const item of content.items) {
        if (!('str' in item) || !item.str.trim()) continue;
        const y = item.transform[5];
        let row = rows.find(row => Math.abs(row.y - y) < 2);
        if (!row) { row = { y, words: [] }; rows.push(row); }
        row.words.push({ x: item.transform[4], text: item.str.trim() });
      }
      for (const row of rows.sort((a, b) => b.y - a.y)) {
        let line = '';
        for (const word of row.words.sort((a, b) => a.x - b.x)) {
          // Se houver duas colunas de compras na mesma linha, preserve os registros separados.
          const dateStart = /^\d{1,2}(?:[/.-]\d{1,2}|\s?(?:JAN|FEV|MAR|ABR|MAI|JUN|JUL|AGO|SET|OUT|NOV|DEZ))(?:\s|$|[/.-])/i;
          if (dateStart.test(word.text) && dateStart.test(line) && /\d[.,]\d{2}\s*$/.test(line)) { lines.push(line); line = ''; }
          line += `${line ? ' ' : ''}${word.text}`;
        }
        lines.push(line);
      }
      page.cleanup();
      if (lines.join('\n').length > 350000) throw new Error('O texto da fatura ultrapassa o limite de leitura.');
    }
    const text = lines.join('\n');
    if (text.trim().length < 30) throw new Error('O PDF não contém texto legível. Use o PDF original exportado pelo banco; PDFs digitalizados ainda não têm leitura por OCR.');
    return text;
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') throw new Error('O PDF está protegido por senha. Exporte uma cópia desbloqueada para importar.');
    throw error;
  } finally { await task.destroy(); }
}
