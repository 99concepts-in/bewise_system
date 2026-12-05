/**
 * @module   prototype/consultant-app/lib/photos
 * @owner    CONSULTANT
 * Purpose:  Photos for the knowledge base (owner 2026-12-05): shrink a picked photo to a light JPEG, and read the text in
 *           it so the photo is searchable and can be a reference. Text reading (Tesseract) loads only when photos are added,
 *           and needs the internet the first time; without it the photo is kept with his caption.
 */
import type { KbImage } from '../data/books'

/** Shrink to at most `max` px on the long side, as JPEG. */
export async function shrinkPhoto(file: File, id: string, max = 1600): Promise<KbImage> {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('not an image')); i.src = url })
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * k)), h = Math.max(1, Math.round(img.naturalHeight * k))
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h)
    return { id, src: c.toDataURL('image/jpeg', 0.82), w, h }
  } finally { URL.revokeObjectURL(url) }
}

/** Read the words in each photo. Gives up quietly (empty text) when the reader can't load, e.g. offline. */
export async function readPhotos(srcs: string[], onStep?: (done: number, total: number) => void, timeoutMs = 90000): Promise<string[]> {
  const out = srcs.map(() => '')
  let worker: { recognize: (s: string) => Promise<{ data: { text: string } }>; terminate: () => Promise<unknown> } | null = null
  const run = (async () => {
    const { createWorker } = await import('tesseract.js')
    worker = await createWorker('eng') as unknown as typeof worker
    for (const [i, s] of srcs.entries()) { onStep?.(i + 1, srcs.length); out[i] = clean((await worker!.recognize(s)).data.text) }
  })()
  try { await Promise.race([run, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), timeoutMs))]) } catch { /* keep what was read */ }
  finally { try { await (worker as { terminate: () => Promise<unknown> } | null)?.terminate() } catch { /* ignore */ } }
  return out
}
const clean = (t: string) => t.replace(/[ \t]+/g, ' ').replace(/-\n(?=[a-z])/g, '').replace(/\n{3,}/g, '\n\n').trim()

export const isImageFile = (f: File) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|gif)$/i.test(f.name)
