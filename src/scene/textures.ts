import * as THREE from 'three'
import { PAINTERS } from './paint'

/** [colour, bump] for the three cards, the shared back and the coin. */
export type Surfaces = { source: ImageBitmap | HTMLCanvasElement | OffscreenCanvas; flipped: boolean }[]

function inWorker() {
  return new Promise<Surfaces>((done, fail) => {
    const w = new Worker(new URL('./paint.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (e: MessageEvent<ImageBitmap[] | string>) => {
      w.terminate()
      if (typeof e.data === 'string') fail(new Error(e.data))
      else done(e.data.map((source) => ({ source, flipped: true })))
    }
    w.onerror = (e) => {
      w.terminate()
      fail(new Error(e.message))
    }
  })
}

export async function paintSurfaces(): Promise<Surfaces> {
  try {
    if (typeof OffscreenCanvas !== 'undefined') return await inWorker()
  } catch (e) {
    console.info('Painting on the page instead.', e)
  }
  await document.fonts.load('700 100px "Space Grotesk Variable"').catch(() => null)
  const all: Surfaces = []
  for (const paint of PAINTERS) {
    await new Promise((r) => setTimeout(r))
    all.push(...paint().map((source) => ({ source, flipped: false })))
  }
  return all
}

export function surface({ source, flipped }: Surfaces[number], srgb: boolean, aniso: number) {
  const t = new THREE.Texture(source as HTMLCanvasElement)
  if (flipped) t.flipY = false
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = aniso
  t.needsUpdate = true
  return t
}
