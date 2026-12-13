import fontUrl from '@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2?url'
import { PAINTERS } from './paint'

// Draws the engraving away from the page, so nothing on screen has to wait for it.
const ctx = self as unknown as { fonts: FontFaceSet; postMessage(m: unknown, t?: Transferable[]): void }
async function run() {
  const face = new FontFace('Space Grotesk Variable', `url(${fontUrl})`, { weight: '300 700' })
  ctx.fonts.add(await face.load())
  // The GPU expects the first row at the bottom.
  const flip = (c: CanvasImageSource) => createImageBitmap(c as OffscreenCanvas, { imageOrientation: 'flipY' })
  const all: ImageBitmap[] = []
  for (const paint of PAINTERS) for (const c of paint()) all.push(await flip(c))
  ctx.postMessage(all, all)
}
run().catch((e) => ctx.postMessage(String(e)))
