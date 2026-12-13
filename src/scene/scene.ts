import * as THREE from 'three'
import { FINISHES } from './paint'
import { surface, type Surfaces } from './textures'
import { BACKDROP_FRAG, BACKDROP_VERT, CARD_FIELD, DUST_FRAG, DUST_VERT, HALO_FRAG, HOLE_FRAG, HOLE_VERT, STRETCH_FRAG } from './shaders'

export const UI_W = 360
export const UI_H = 774

const PW = 1.5
const PH = 3.1
const PD = 0.12
const SW = 1.4
const SH = SW * (UI_H / UI_W)
const CW = 1.78
const CH = CW / 1.586
const GLOW = ['#dc8f9f', '#f2cd8e', '#d9b48e']

type Pose = { p: THREE.Vector3; q: THREE.Quaternion }
const pose = (x: number, y: number, z: number, rx: number, ry: number, rz: number): Pose => ({
  p: new THREE.Vector3(x, y, z),
  q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
})
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const seg = (v: number, a: number, b: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * t * (t * (t * 6 - 15) + 10)
}
const outExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t))

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape()
  const x = -w / 2
  const y = -h / 2
  s.moveTo(x + r, y)
  s.lineTo(x + w - r, y)
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false)
  s.lineTo(x + w, y + h - r)
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false)
  s.lineTo(x + r, y + h)
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false)
  s.lineTo(x, y + r)
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false)
  return s
}

function slab(w: number, h: number, r: number, d: number, bevel: number, seg = 14) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r - bevel), {
    depth: d - bevel * 2,
    bevelEnabled: true,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 4,
    curveSegments: seg,
  })
  g.translate(0, 0, -(d - bevel * 2) / 2)
  return g
}

/** Loads the prefiltered studio light baked by scripts/bake.mjs. */
async function studio(renderer: THREE.WebGLRenderer) {
  const r = await fetch(import.meta.env.BASE_URL + 'studio.bin')
  if (!r.ok || !r.body) throw new Error('studio light missing')
  const raw = await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const levels: { width: number; height: number; image: THREE.DataTexture[] }[] = []
  let at = 0
  for (let size = 128; size >= 8; size >>= 1) {
    const image = Array.from({ length: 6 }, () => {
      const d = new THREE.DataTexture(new Uint32Array(raw, at, size * size), size, size, THREE.RGBFormat, THREE.UnsignedInt5999Type)
      at += size * size * 4
      return d
    })
    levels.push({ width: size, height: size, image })
  }
  const t = new THREE.CubeTexture(levels[0].image as never, THREE.CubeReflectionMapping)
  t.format = THREE.RGBFormat as never
  t.type = THREE.UnsignedInt5999Type
  t.colorSpace = THREE.NoColorSpace
  t.minFilter = THREE.LinearMipmapLinearFilter
  t.magFilter = THREE.LinearFilter
  t.generateMipmaps = false
  // Marks the data as already filtered, in the orientation the GPU rendered it.
  t.isRenderTargetTexture = true
  ;(t as unknown as { isPMREMTexture: boolean }).isPMREMTexture = true
  t.mipmaps = levels.slice(1) as never
  t.needsUpdate = true
  renderer.initTexture(t)
  t.mipmaps = levels.map(({ width, height }) => ({ width, height })) as never
  return t
}

export type SceneState = {
  /** 0 = hero, 1 = isometric */
  p: number
  /** portrait layouts park the phone lower until the visitor scrolls */
  lift: number
  /** 0..1 while the chosen card is shown on its own */
  q: number
  locked: boolean
  mx: number
  my: number
  engaged: boolean
  selected: number
  animate: boolean
}

/** Hands the main thread back so typing, scrolling and the headline stay smooth. */
const breathe = () => new Promise<void>((r) => setTimeout(r))

export { paintSurfaces } from './textures'

export async function createScene(canvas: HTMLCanvasElement, display: HTMLElement, surfaces: Surfaces) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0, 0)
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.0
  await breathe()
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())

  const scene = new THREE.Scene()
  scene.environment = await studio(renderer)
  await breathe()
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 40)

  const key = new THREE.DirectionalLight('#fff0dd', 1.5)
  key.position.set(-2.4, 4.2, 5)
  scene.add(key)

  const field = {
    uCardInv: { value: [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()] },
    uCardGlow: { value: GLOW.map((c) => new THREE.Color(c)) },
    uCardHalf: { value: new THREE.Vector2(CW / 2, CH / 2) },
    uKey: { value: key.position.clone().normalize() },
  }
  const additive = {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  } as const

  /** Lets a standard material receive the analytic card shadows. */
  const shadowed = <T extends THREE.MeshStandardMaterial>(m: T, self: number) => {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, field, { uSelf: { value: self } })
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;')
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vWP;\nuniform int uSelf;\n${CARD_FIELD}`)
        .replace('#include <opaque_fragment>', 'outgoingLight*=cardShadow(vWP,uSelf);\n#include <opaque_fragment>')
    }
    m.customProgramCacheKey = () => 'shadowed'
    return m
  }

  // Backdrop
  const back = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERT,
    fragmentShader: BACKDROP_FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uT: { value: 0 },
      uAspect: { value: 1 },
      uFocus: { value: new THREE.Vector2(0.72, 0.5) },
      uAmt: { value: 0 },
      uMouse: { value: new THREE.Vector2() },
    },
  })
  const small = new THREE.WebGLRenderTarget(384, 216, { type: THREE.HalfFloatType, depthBuffer: false })
  const folds = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back)
  folds.frustumCulled = false
  const backScene = new THREE.Scene()
  backScene.add(folds)
  const backdrop = new THREE.Mesh(
    folds.geometry,
    new THREE.ShaderMaterial({ vertexShader: BACKDROP_VERT, fragmentShader: STRETCH_FRAG, depthTest: false, depthWrite: false, uniforms: { uTex: { value: small.texture } } }),
  )
  backdrop.frustumCulled = false
  backdrop.renderOrder = -10
  scene.add(backdrop)

  // Phone
  const phone = new THREE.Group()
  scene.add(phone)
  const metal = shadowed(new THREE.MeshPhysicalMaterial({ color: '#8d7452', metalness: 1, roughness: 0.26, clearcoat: 0.4, clearcoatRoughness: 0.2 }), -1)
  phone.add(new THREE.Mesh(slab(PW, PH, 0.245, PD, 0.026, 28), metal))
  const glass = shadowed(new THREE.MeshPhysicalMaterial({ color: '#0c0908', metalness: 0.2, roughness: 0.12, clearcoat: 1 }), -1)
  const bezelShape = roundedRect(PW - 0.034, PH - 0.034, 0.228)
  const bezel = new THREE.Mesh(new THREE.ShapeGeometry(bezelShape, 28), glass)
  bezel.position.z = PD / 2 + 0.001
  phone.add(bezel)
  const backGlass = bezel.clone()
  backGlass.rotation.y = Math.PI
  backGlass.position.z = -PD / 2 - 0.001
  backGlass.material = shadowed(new THREE.MeshPhysicalMaterial({ color: '#4b1c29', metalness: 0.3, roughness: 0.35, clearcoat: 1 }), -1)
  phone.add(backGlass)
  const hole = new THREE.ShaderMaterial({
    vertexShader: HOLE_VERT,
    fragmentShader: HOLE_FRAG,
    blending: THREE.NoBlending,
    uniforms: { ...field, uOn: { value: 0 }, uSeam: { value: 1 } },
  })
  const win = new THREE.Mesh(new THREE.ShapeGeometry(roundedRect(SW, SH, 0.185), 28), hole)
  win.position.z = PD / 2 + 0.004
  phone.add(win)
  for (const [x, y, h] of [
    [-1, 0.62, 0.2],
    [-1, 0.28, 0.34],
    [-1, -0.14, 0.34],
    [1, 0.34, 0.5],
  ]) {
    const b = new THREE.Mesh(slab(0.03, h, 0.014, 0.045, 0.008, 6), metal)
    b.position.set((x * (PW + 0.012)) / 2, y + 0.3, 0)
    phone.add(b)
  }

  // Cards
  const cardGeo = slab(CW, CH, 0.09, 0.03, 0.005, 16)
  const uv = cardGeo.attributes.uv
  const pos = cardGeo.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / CW + 0.5, pos.getY(i) / CH + 0.5)
  // Caps come as one group, back half first. Split them so the back gets its own face.
  const caps = cardGeo.groups[0].count
  const sides = cardGeo.groups[1].count
  cardGeo.clearGroups()
  cardGeo.addGroup(0, caps / 2, 2)
  cardGeo.addGroup(caps / 2, caps / 2, 0)
  cardGeo.addGroup(caps, sides, 1)
  const pair = (i: number) => ({ map: surface(surfaces[i * 2], true, aniso), bump: surface(surfaces[i * 2 + 1], false, aniso) })
  const bt = pair(3)
  await breathe()
  const haloGeo = new THREE.PlaneGeometry(CW + 1.3, CH + 1.3)
  const cardMaps: THREE.Texture[] = []
  const cards: { mesh: THREE.Mesh; halo: THREE.ShaderMaterial; slot: number; edge: THREE.MeshBasicMaterial }[] = []
  for (const [i, f] of FINISHES.entries()) {
    await breathe()
    const t = pair(i)
    cardMaps.push(t.map, t.bump)
    const face = shadowed(
      new THREE.MeshPhysicalMaterial({
        map: t.map,
        bumpMap: t.bump,
        bumpScale: 1.6,
        metalness: 0.86,
        roughness: f.rough,
        clearcoat: 0.75,
        clearcoatRoughness: 0.16,
      }),
      i,
    )
    const edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(GLOW[i]).multiplyScalar(1.05) })
    const rear = shadowed(
      new THREE.MeshPhysicalMaterial({ color: f.base, map: bt.map, bumpMap: bt.bump, bumpScale: 1.6, metalness: 0.86, roughness: f.rough, clearcoat: 0.75, clearcoatRoughness: 0.16 }),
      i,
    )
    const mesh = new THREE.Mesh(cardGeo, [face, edge, rear])
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.ShaderMaterial({
        ...additive,
        side: THREE.DoubleSide,
        vertexShader: HOLE_VERT,
        fragmentShader: HALO_FRAG,
        uniforms: { uColor: { value: new THREE.Color(GLOW[i]) }, uAmt: { value: 1 }, uHalf: { value: new THREE.Vector2(CW / 2, CH / 2) } },
      }),
    )
    halo.renderOrder = 5
    mesh.add(halo)
    scene.add(mesh)
    cards.push({ mesh, halo: halo.material as THREE.ShaderMaterial, slot: 2 - i, edge })
  }
  await breathe()

  // Coins
  const ct = pair(4)
  const coinFace = shadowed(new THREE.MeshPhysicalMaterial({ map: ct.map, bumpMap: ct.bump, bumpScale: 3, metalness: 1, roughness: 0.27, clearcoat: 0.3 }), -1)
  const coinEdge = shadowed(new THREE.MeshPhysicalMaterial({ color: '#c9a56a', metalness: 1, roughness: 0.3, clearcoat: 0.3 }), -1)
  const coinGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.034, 72)
  coinGeo.rotateX(Math.PI / 2)
  const coins = [0, 1, 2, 3].map((i) => {
    const m = new THREE.Mesh(coinGeo, [coinEdge, coinFace, coinFace])
    m.scale.setScalar([1.05, 0.72, 1.35, 0.6][i])
    scene.add(m)
    return m
  })

  // Dust
  const N = 130
  const dp = new Float32Array(N * 3)
  const ds = new Float32Array(N)
  for (let i = 0; i < N; i++) {
    dp.set([(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 6, -0.5 - Math.random() * 3.5], i * 3)
    ds[i] = 0.2 + Math.random() ** 3 * 0.8
  }
  const dg = new THREE.BufferGeometry()
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3))
  dg.setAttribute('aS', new THREE.BufferAttribute(ds, 1))
  const dustMat = new THREE.ShaderMaterial({
    ...additive,
    vertexShader: DUST_VERT,
    fragmentShader: DUST_FRAG,
    uniforms: { uT: { value: 0 }, uPx: { value: 3 }, uP: { value: 0 }, uAmt: { value: 0 } },
  })
  const dust = new THREE.Points(dg, dustMat)
  dust.frustumCulled = false
  scene.add(dust)

  // ---- choreography ----
  let vw = 1
  let vh = 1
  let portrait = false
  let dpr = 1
  /** Learned on this device: share of the full resolution it can draw in time. */
  let quality = Number(sessionStorage.getItem('mivo-quality')) || 1

  const A = { phone: pose(0, 0, 0, 0, 0, 0), cards: [] as Pose[], coins: [] as THREE.Vector3[] }
  const B = { phone: pose(0, 0, 0, 0, 0, 0) }
  /** Where the single card floats. */
  const C = new THREE.Vector3()
  // Slots above the display, in phone space. Cards lie in portrait there.
  const SLOTS = [pose(0.02, -0.62, 0.34, 0.2, 0, -Math.PI / 2), pose(0.05, -0.02, 0.86, 0.1, 0.03, -Math.PI / 2), pose(0.1, 0.46, 1.38, 0.02, 0.1, -Math.PI / 2 + 0.12)]
  const UNDER = [pose(0, -0.3, -0.35, 0.16, 0, -Math.PI / 2), pose(0, 0, -0.5, 0.16, 0, -Math.PI / 2), pose(0, 0.3, -0.65, 0.16, 0, -Math.PI / 2)]

  function resize(w: number, h: number) {
    vw = w
    vh = h
    portrait = w / h < 0.9
    // Above two million pixels more resolution costs a lot and shows little. The phone display is HTML and always sharp.
    dpr = quality * Math.min(window.devicePixelRatio || 1, portrait ? 1.6 : 1.75, Math.sqrt(2e6 / (w * h)))
    renderer.setDrawingBufferSize(w, h, dpr)
    camera.aspect = w / h
    camera.position.set(0, 0, portrait ? Math.max(9.2, 4.7 / (w / h)) : 9.2)
    camera.updateProjectionMatrix()
    back.uniforms.uAspect.value = w / h
    small.setSize(portrait ? 216 : 384, portrait ? 384 : 216)
    dustMat.uniforms.uPx.value = 2.6 * dpr

    const half = Math.tan((14 * Math.PI) / 180) * camera.position.z * camera.aspect
    const cx = portrait ? 0 : Math.min(half * 0.5, 2.05)
    A.phone = portrait ? pose(0, 0, 0, 0.02, -0.16, 0.03) : pose(cx, -0.06, 0, 0.05, -0.36, 0.07)
    A.cards = portrait
      ? [pose(-0.62, 0.95, -0.5, 0.1, 0.3, 0.5), pose(0.62, 0.35, -0.85, 0.1, -0.2, 0.72), pose(-0.5, -0.8, -0.8, -0.1, 0.3, -0.5)]
      : [pose(cx - 0.98, 0.62, -0.42, 0.06, 0.34, 0.42), pose(cx + 0.72, 1.02, -0.95, 0.1, -0.2, 0.36), pose(cx - 0.86, -0.86, -0.75, -0.16, 0.42, -0.3)]
    A.coins = portrait
      ? [new THREE.Vector3(0.82, -0.95, 0.5), new THREE.Vector3(-0.86, 0.2, 0.4), new THREE.Vector3(0.8, 1.35, -1), new THREE.Vector3(-0.8, -1.35, 0.3)]
      : [new THREE.Vector3(cx + 1.06, -0.72, 0.6), new THREE.Vector3(cx - 1.38, -0.02, 0.5), new THREE.Vector3(cx + 1.35, 0.35, -1.4), new THREE.Vector3(cx - 0.6, -1.52, 0.7)]
    // Distance that makes the card fill a set share of the width.
    const share = portrait ? (w / h < 0.62 ? 0.78 : 0.62) : Math.min(0.46, 0.72 / (w / h))
    const dist = CW / (share * 2 * Math.tan((14 * Math.PI) / 180) * camera.aspect)
    C.set(portrait ? 0 : dist * Math.tan((14 * Math.PI) / 180) * camera.aspect * 0.46, portrait ? dist * 0.075 : 0, camera.position.z - dist)
    B.phone = portrait ? pose(w / h < 0.62 ? -0.16 : -0.1, w / h < 0.62 ? 0.42 : 0.1, w / h < 0.62 ? -3.4 : -1.5, -0.92, 0.1, 0.62) : pose(-half * 0.42, -0.6, -0.35, -0.95, 0.12, 0.66)
  }

  const s = { p: 0, lift: 0, q: 0, lock: 0, kick: 0, was: false, mx: 0, my: 0, eng: 0, intro: 0 }
  const tmpP = new THREE.Vector3()
  const tmpQ = new THREE.Quaternion()
  const tmpE = new THREE.Euler()
  const M = new THREE.Matrix4()
  const local = new THREE.Matrix4()
  const viewport = new THREE.Matrix4()
  const one = new THREE.Vector3(1, 1, 1)
  const world = { p: new THREE.Vector3(), q: new THREE.Quaternion(), n: new THREE.Vector3() }

  const toWorld = (l: Pose) => {
    world.p.copy(l.p).applyQuaternion(phone.quaternion).add(phone.position)
    world.q.copy(phone.quaternion).multiply(l.q)
    return world
  }

  /** Projects the HTML display onto the phone with the same camera maths. */
  function placeDisplay() {
    local.set(SW / UI_W, 0, 0, -SW / 2, 0, -SH / UI_H, 0, SH / 2, 0, 0, 1, win.position.z, 0, 0, 0, 1)
    viewport.set(vw / 2, 0, 0, vw / 2, 0, -vh / 2, 0, vh / 2, 0, 0, 1, 0, 0, 0, 0, 1)
    phone.updateMatrixWorld()
    M.copy(viewport).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse).multiply(phone.matrixWorld).multiply(local)
    const e = M.elements
    // Flatten depth: keep x, y and w only. Normalise so numbers stay readable.
    const k = 1 / e[15]
    display.style.transform = `matrix3d(${[e[0] * k, e[1] * k, 0, e[3] * k, e[4] * k, e[5] * k, 0, e[7] * k, 0, 0, 1, 0, e[12] * k, e[13] * k, 0, 1].map((v) => v.toFixed(7)).join(',')})`
  }

  let t = 0
  function frame(dt: number, st: SceneState) {
    dt = Math.min(dt, 0.05)
    const damp = (cur: number, to: number, rate: number) => (st.animate ? cur + (to - cur) * (1 - Math.exp(-rate * dt)) : to)
    if (st.animate) t += dt
    s.intro = 1.7
    s.p = damp(s.p, st.p, 9)
    s.lift = damp(s.lift, st.lift, 10)
    s.q = damp(s.q, st.q, 8)
    s.lock = damp(s.lock, st.locked ? 1 : 0, 7)
    if (st.locked !== s.was) (s.was = st.locked), (s.kick = 1)
    s.kick = damp(s.kick, 0, 4)
    // Idle movement fades in, so the first frame matches the poster image.
    const live = st.animate ? Math.min(1, t / 2.5) : 0
    s.mx = damp(s.mx, st.animate ? st.mx : 0, 3.2)
    s.my = damp(s.my, st.animate ? st.my : 0, 3.2)
    s.eng = damp(s.eng, st.engaged && st.p < 0.2 ? 1 : 0, 5)

    const inP = outExpo(clamp(s.intro / 1.5))
    const lie = seg(s.p, 0.04, 0.6)
    const free = 1 - lie
    const bob = Math.sin(t * 0.7) * live
    const solo = seg(s.q, 0, 0.17)

    // Phone
    phone.position.lerpVectors(A.phone.p, B.phone.p, lie)
    phone.quaternion.slerpQuaternions(A.phone.q, B.phone.q, lie)
    tmpQ.setFromEuler(tmpE.set((1 - inP) * 0.5, (1 - inP) * -1.1, (1 - inP) * -0.2))
    phone.quaternion.multiply(tmpQ)
    const calm = 1 - s.eng * 0.75
    tmpQ.setFromEuler(tmpE.set(-s.my * 0.07 * calm, s.mx * 0.12 * calm + s.eng * free * (portrait ? 0.1 : 0.22), 0))
    phone.quaternion.multiply(tmpQ)
    if (lie > 0) {
      tmpQ.setFromAxisAngle(tmpP.set(0, 0, 1), seg(s.p, 0.5, 1) * 0.16 * lie)
      phone.quaternion.multiply(tmpQ)
    }
    phone.position.y += bob * 0.022 * (1 - s.eng) - (1 - inP) * 1.1 - s.lift - solo * (portrait ? 6.5 : 5)
    phone.updateMatrixWorld()

    // Cards
    cards.forEach((c, i) => {
      const order = (i - st.selected + 3) % 3 // selected card takes the top slot
      const want = 2 - order
      if (!st.animate) c.slot = want
      else c.slot += (want - c.slot) * (1 - Math.exp(-4.6 * dt))
      const a = A.cards[i]
      const ic = outExpo(clamp((s.intro - 0.16 - i * 0.085) / 1.35))
      const spread = 1 + s.eng * 0.06 * free
      tmpP.copy(a.p).sub(A.phone.p).multiplyScalar(spread).add(A.phone.p)
      tmpP.lerp(world.p.set(A.phone.p.x, A.phone.p.y - 0.9, -0.9), 1 - ic)
      tmpP.x += s.mx * (0.05 + i * 0.035) * free
      tmpP.y += Math.sin(t * 0.62 + i * 1.9) * live * 0.035 * free + s.my * (0.03 + i * 0.02) * free - s.lift
      tmpQ.copy(a.q)
      const tilt = Math.sin(t * 0.5 + i * 2.3) * 0.035 * live
      tmpQ.multiply(new THREE.Quaternion().setFromEuler(tmpE.set(tilt - s.my * 0.12, s.mx * 0.22 + tilt + (1 - ic) * 1.6, 0)))

      // Slide beneath the phone, then rise through the display one after another.
      const under = seg(s.p, 0.04 + i * 0.02, 0.4 + i * 0.02)
      if (under > 0) {
        const u = toWorld(UNDER[i])
        tmpP.lerp(u.p, under)
        tmpQ.slerp(u.q, under)
      }
      // While the phone tips back, a corner could poke through the display. Keep the whole card behind it.
      if (under > 0) {
        const n = world.n.set(0, 0, 1).applyQuaternion(phone.quaternion)
        let front = -9
        for (const x of [-CW / 2, CW / 2])
          for (const y of [-CH / 2, CH / 2]) front = Math.max(front, world.p.set(x, y, 0).applyQuaternion(tmpQ).add(tmpP).sub(phone.position).dot(n))
        tmpP.addScaledVector(n, -Math.max(0, front + PD / 2 + 0.06) * Math.min(1, under * 12))
      }
      const rise = seg(s.p, 0.44 + (2 - want) * 0.1, 0.8 + (2 - want) * 0.1)
      if (rise > 0) {
        const lo = Math.floor(clamp(c.slot / 2) * 1.9999)
        const f = c.slot - lo
        const slotP = new THREE.Vector3().lerpVectors(SLOTS[lo].p, SLOTS[lo + 1].p, f)
        const slotQ = new THREE.Quaternion().slerpQuaternions(SLOTS[lo].q, SLOTS[lo + 1].q, f)
        // A card changing places swings out sideways instead of cutting through the others.
        const swing = Math.sin(clamp(Math.abs(want - c.slot) / 2) * Math.PI)
        slotP.x += (want > c.slot ? 1 : -1) * swing * 1.15
        slotP.z += Math.sin(t * 0.8 + i * 2) * live * 0.025
        const w = toWorld({ p: slotP, q: slotQ })
        tmpP.lerp(w.p, rise)
        tmpQ.slerp(w.q, rise)
      }
      const mine = i === st.selected
      if (solo > 0 && mine) {
        // Scroll turns the card: front, back, front again, with a slow drift in between.
        const turn = seg(s.q, 0.36, 0.48) + seg(s.q, 0.66, 0.78)
        const ry = -0.42 + turn * Math.PI + s.q * 0.62 + s.mx * 0.16 + Math.sin(s.kick * 9) * s.kick * 0.1
        const e = tmpE.set(0.16 - s.q * 0.2 - s.my * 0.12, ry, 0.1 - s.q * 0.16)
        tmpP.lerp(world.p.set(C.x, C.y + bob * 0.03, C.z), solo)
        tmpQ.slerp(world.q.setFromEuler(e), solo)
      }
      const dim = mine ? s.lock * solo : 0
      c.edge.color.set(GLOW[i]).multiplyScalar(1.05 - dim * 0.85)
      c.mesh.position.copy(tmpP)
      c.mesh.quaternion.copy(tmpQ)
      c.halo.uniforms.uAmt.value = ic * (0.5 + 0.5 * rise + 0.45 * (mine ? rise : 0)) * (1 - solo * 0.45) * (1 - dim * 0.95)
      c.mesh.updateMatrixWorld()
      field.uCardInv.value[i].compose(c.mesh.position, c.mesh.quaternion, one).invert()
    })

    // Coins drift upwards and out while the phone lies down.
    coins.forEach((m, i) => {
      const a = A.coins[i]
      const ic = outExpo(clamp((s.intro - 0.3 - i * 0.07) / 1.4))
      const go = seg(s.p, 0, 0.62)
      m.position.set(
        a.x + s.mx * (0.08 + i * 0.05),
        a.y + Math.sin(t * 0.55 + i * 1.7) * 0.06 * live - (1 - ic) * 2.4 + go * (4.4 + i * 0.7) + s.my * 0.06 - s.lift,
        a.z,
      )
      const spin = (st.animate ? t * 0.35 : 0) + i * 1.3 + go * 4 + (1 - ic) * 5
      m.rotation.set(0.35 + i * 0.2, Math.sin(spin) * 0.9, 0.2 + i * 0.4)
    })

    // A locked card goes dark: only it is on screen then, so dim the whole room.
    scene.environmentIntensity = 1.15 - s.lock * solo * 0.98
    key.intensity = 1.5 - s.lock * solo * 1.25
    back.uniforms.uT.value = t
    back.uniforms.uAmt.value = (1 - s.lock * solo * 0.55)
    back.uniforms.uMouse.value.set(s.mx, s.my)
    tmpP.copy(phone.position).project(camera)
    tmpP.y = Math.max(tmpP.y, -0.4)
    tmpP.lerp(world.p.copy(C).project(camera), solo)
    back.uniforms.uFocus.value.set(tmpP.x * 0.5 + 0.5, tmpP.y * 0.5 + 0.54)
    dustMat.uniforms.uT.value = t
    dustMat.uniforms.uP.value = s.p
    dustMat.uniforms.uAmt.value = clamp(s.intro)
    hole.uniforms.uOn.value = outExpo(clamp((s.intro - 0.35) / 0.9))

    placeDisplay()
    renderer.setRenderTarget(small)
    renderer.render(backScene, camera)
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
  }

  // Compile off the main thread and upload textures one by one before the first frame.
  await renderer.compileAsync(scene, camera)
  await renderer.compileAsync(backScene, camera)
  for (const t of [bt.map, bt.bump, ...cardMaps, ct.map, ct.bump]) {
    await breathe()
    renderer.initTexture(t)
  }

  return {
    resize,
    frame,
    /** Drops resolution when the device cannot hold the frame rate. */
    soften() {
      if (quality < 0.8) return
      quality *= 0.86
      // A reload in the same visit starts at the right size instead of switching again.
      sessionStorage.setItem('mivo-quality', String(quality))
      resize(vw, vh)
    },
    dispose() {
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose()
        ;([] as THREE.Material[]).concat(m.material ?? []).forEach((x) => x.dispose())
      })
      small.dispose()
      back.dispose()
      renderer.dispose()
    },
  }
}
