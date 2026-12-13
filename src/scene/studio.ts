import * as THREE from 'three'

// Dev-only source of the baked light in public/studio.bin. Run scripts/bake.mjs after changing it.
/** Studio made of soft boxes: warm key, wine fill, gold kicker. */
export function bakeStudio() {
  const renderer = new THREE.WebGLRenderer()
  const s = new THREE.Scene()
  const box = (w: number, h: number, c: string, k: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide }),
    )
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    s.add(m)
  }
  s.background = new THREE.Color('#2e2022')
  box(7, 2.2, '#fff3e2', 9, -1, 6, 3)
  box(1.1, 7, '#ffe2bd', 11, -6.5, 1, 2.5)
  box(1.6, 6, '#e58aa0', 5, 6.5, 0.5, 2)
  box(5, 1, '#ffd79a', 6, 2, -5.5, 3)
  box(4.5, 3.2, '#fff1de', 3.4, 2.5, 3, 7)
  box(3, 5, '#f7d9b8', 1.5, -3, -1.5, 7)
  box(8, 5, '#6b2a3b', 1.6, 0, 0, -7)
  const pm = new THREE.PMREMGenerator(renderer) as THREE.PMREMGenerator & { _setSize(n: number): void; _cubeSize: number }
  pm._setSize = () => (pm._cubeSize = 128) // the soft boxes need no more than 128 px per face
  const rt = pm.fromScene(s, 0.025)

  // Read every mip of every face straight from the GPU texture.
  const gl = renderer.getContext() as WebGL2RenderingContext
  const tex = (renderer.properties.get(rt.texture) as { __webglTexture: WebGLTexture }).__webglTexture
  gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
  const bytes: number[] = []
  for (let size = 128, lod = 0; size >= 8; size >>= 1, lod++)
    for (let face = 0; face < 6; face++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, tex, lod)
      const px = new Float32Array(size * size * 4)
      gl.readPixels(0, 0, size, size, gl.RGBA, gl.FLOAT, px)
      const out = new Uint32Array(size * size)
      for (let i = 0; i < out.length; i++) out[i] = rgb9e5(px[i * 4], px[i * 4 + 1], px[i * 4 + 2])
      for (const v of new Uint8Array(out.buffer)) bytes.push(v)
    }
  if (gl.getError()) throw new Error('reading the light failed')
  return bytes
}

function rgb9e5(r: number, g: number, b: number) {
  const max = Math.max(r, g, b, 0)
  if (max < 1e-8) return 0
  let e = Math.max(-16, Math.floor(Math.log2(max))) + 16
  let d = 2 ** (e - 24)
  if (Math.round(max / d) === 512) (e += 1), (d *= 2)
  const q = (v: number) => Math.min(511, Math.round(Math.max(v, 0) / d))
  return ((e << 27) | (q(b) << 18) | (q(g) << 9) | q(r)) >>> 0
}
