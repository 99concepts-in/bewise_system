/**
 * @module   prototype/consultant-app/lib/readbook
 * @owner    CONSULTANT
 * Purpose:  Read an uploaded book (PDF, TXT or Markdown) into pages of text. The PDF reader loads only when a PDF is added.
 */
export async function readBook(file: File, onPage?: (done: number, total: number) => void): Promise<{ pages: string[]; paged: boolean }> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const pdfjs = await import('pdfjs-dist')
    // bundled as a plain .js worker (some hosts serve .mjs with the wrong type)
    const PdfWorker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?worker')).default
    if (!pdfjs.GlobalWorkerOptions.workerPort) pdfjs.GlobalWorkerOptions.workerPort = new PdfWorker()
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      let last = -1, text = ''
      for (const it of content.items as { str: string; transform: number[]; hasEOL?: boolean }[]) {
        const y = Math.round(it.transform[5])
        if (last !== -1 && Math.abs(y - last) > 14) text += '\n\n' // a bigger gap is a new paragraph
        else if (last !== -1 && y !== last) text += '\n'
        text += it.str + (it.hasEOL ? '\n' : '')
        last = y
      }
      pages.push(text)
      onPage?.(i, doc.numPages)
    }
    return { pages, paged: true }
  }
  return { pages: [await file.text()], paged: false }
}

export const titleFromFile = (name: string) => name.replace(/\.(pdf|txt|md|markdown)$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^./, (c) => c.toUpperCase())
