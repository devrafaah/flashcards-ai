import { PDFParse } from "pdf-parse";

export class PdfInputError extends Error {}
export const MAX_PAGES = 50;
export const pageLimitMessage = `Escolha um intervalo de até ${MAX_PAGES} páginas por geração.`;

export async function extrairTextoPDF(buffer: Buffer, range?: { start: number; end: number }) {
  const pdf = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    let partial: number[] | undefined;
    const info = await pdf.getInfo();
    if ((range ? range.end - range.start + 1 : info.total) > MAX_PAGES) {
      throw new PdfInputError(`O PDF tem ${info.total} páginas. ${pageLimitMessage}`);
    }
    if (range) {
      if (range.end > info.total) throw new PdfInputError(`O PDF tem apenas ${info.total} página(s).`);
      partial = Array.from({ length: range.end - range.start + 1 }, (_, i) => range.start + i);
    }
    const result = await pdf.getText({ partial });
    const pages = result.pages.filter(page => page.text.trim());
    if (!pages.length) throw new PdfInputError("As páginas selecionadas não contêm texto legível.");
    return pages.map(page => `Página ${page.num}\n${page.text}`).join("\n\n");
  } finally {
    await pdf.destroy();
  }
}
