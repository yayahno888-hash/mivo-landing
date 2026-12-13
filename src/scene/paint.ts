// Every surface is drawn in code: base colour, engraving (bump) and roughness.

export type Finish = { base: string; hi: string; lo: string; line: string; mark: string; rough: number }

export const FINISHES: Finish[] = [
  { base: '#97606e', hi: '#b98592', lo: '#643c48', line: '#f0ccd4', mark: '#f0d9b4', rough: 0.34 },
  { base: '#d2ab80', hi: '#efd3ad', lo: '#a37d58', line: '#fff0cf', mark: '#3b1a23', rough: 0.3 },
  { base: '#514d50', hi: '#77727a', lo: '#2c292c', line: '#a0948c', mark: '#dcc297', rough: 0.4 },
]

const W = 1440
const H = 908

type Ctx = CanvasRenderingContext2D
function canvas(w: number, h: number) {
  const c = typeof document === 'undefined' ? (new OffscreenCanvas(w, h) as unknown as HTMLCanvasElement) : document.createElement('canvas')
  c.width = w
  c.height = h
  // Drawn by the processor: the GPU would queue this in front of the live scene and block the page.
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const
}

/** Security-print rosette: many phase-shifted closed curves. */
function rosette(g: Ctx, cx: number, cy: number, R: number, lines: number, petals: number, depth: number) {
  for (let i = 0; i < lines; i++) {
    const k = i / lines
    g.beginPath()
    for (let a = 0; a <= 420; a++) {
      const t = (a / 420) * Math.PI * 2
      const r = R * (0.22 + 0.78 * k) * (1 + depth * Math.sin(petals * t + k * 5.2) + depth * 0.45 * Math.cos(petals * 2 * t - k * 8))
      const x = cx + Math.cos(t) * r
      const y = cy + Math.sin(t) * r
      a ? g.lineTo(x, y) : g.moveTo(x, y)
    }
    g.stroke()
  }
}

function mark(g: Ctx, x: number, y: number, s: number) {
  g.save()
  g.translate(x, y)
  g.transform(1, 0, -0.32, 1, 0, 0)
  for (let i = 0; i < 3; i++) {
    g.beginPath()
    g.roundRect(i * s * 0.42, i === 2 ? s * 0.16 : 0, s * 0.27, i === 2 ? s * 0.84 : s, s * 0.135)
    g.fill()
  }
  g.restore()
}

function chip(g: Ctx, x: number, y: number, w: number, h: number, bump: boolean) {
  const gr = g.createLinearGradient(x, y, x + w, y + h)
  if (bump) gr.addColorStop(0, '#d0d0d0'), gr.addColorStop(1, '#d0d0d0')
  else gr.addColorStop(0, '#f3dfb6'), gr.addColorStop(0.5, '#c9a86e'), gr.addColorStop(1, '#ecd3a2')
  g.fillStyle = gr
  g.beginPath()
  g.roundRect(x, y, w, h, 22)
  g.fill()
  g.strokeStyle = bump ? '#303030' : '#6d5430'
  g.lineWidth = 4
  g.beginPath()
  const c = 0.34
  g.roundRect(x + w * c, y + h * 0.26, w * (1 - 2 * c), h * 0.48, 14)
  for (const yy of [0.26, 0.5, 0.74]) {
    g.moveTo(x, y + h * yy)
    g.lineTo(x + w * c, y + h * yy)
    g.moveTo(x + w * (1 - c), y + h * yy)
    g.lineTo(x + w, y + h * yy)
  }
  g.moveTo(x + w / 2, y)
  g.lineTo(x + w / 2, y + h * 0.26)
  g.moveTo(x + w / 2, y + h * 0.74)
  g.lineTo(x + w / 2, y + h)
  g.stroke()
}

function waves(g: Ctx, x: number, y: number) {
  g.lineWidth = 7
  g.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    g.beginPath()
    g.arc(x, y, 14 + i * 17, -0.62, 0.62)
    g.stroke()
  }
}

function wordmark(g: Ctx, x: number, y: number, size: number) {
  g.font = `700 ${size}px "Space Grotesk Variable"`
  g.letterSpacing = `${-size * 0.05}px`
  g.textBaseline = 'alphabetic'
  g.fillText('mivo', x, y)
}

function card(f: Finish, index: number) {
  const [cm, m] = canvas(W, H)
  const [cb, b] = canvas(W, H)

  const gr = m.createLinearGradient(0, 0, W, H)
  gr.addColorStop(0, f.hi)
  gr.addColorStop(0.42, f.base)
  gr.addColorStop(1, f.lo)
  m.fillStyle = gr
  m.fillRect(0, 0, W, H)

  b.fillStyle = '#808080'
  b.fillRect(0, 0, W, H)
  // Brushed grain, so highlights stretch along the card.
  for (let i = 0; i < 1500; i++) {
    const v = 112 + Math.random() * 32
    b.fillStyle = `rgba(${v},${v},${v},.5)`
    b.fillRect(Math.random() * W - 200, Math.random() * H, 200 + Math.random() * 700, 1)
  }

  // Each finish carries its own rosette.
  const petals = [7, 12, 5][index]
  const depth = [0.16, 0.09, 0.24][index]
  m.strokeStyle = f.line
  m.globalAlpha = 0.34
  m.lineWidth = 1.5
  rosette(m, W * 0.76, H * 0.5, H * 0.66, 46, petals, depth)
  m.globalAlpha = 1
  b.strokeStyle = '#1c1c1c'
  b.lineWidth = 2.4
  rosette(b, W * 0.76, H * 0.5, H * 0.66, 46, petals, depth)

  m.fillStyle = f.mark
  m.strokeStyle = f.mark
  wordmark(m, 92, 206, 150)
  mark(m, W - 206, H - 208, 116)
  waves(m, 338, 476)
  b.fillStyle = '#ffffff'
  b.strokeStyle = '#ffffff'
  wordmark(b, 92, 206, 150)
  mark(b, W - 206, H - 208, 116)
  waves(b, 338, 476)
  chip(m, 96, 392, 196, 156, false)
  chip(b, 96, 392, 196, 156, true)

  return [cm, cb]
}

/** Shared by all finishes: light grey, tinted by the material colour. Shows no number on purpose. */
function back() {
  const [cm, m] = canvas(W, H)
  const [cb, b] = canvas(W, H)
  // The back is seen from behind, so draw mirrored.
  for (const g of [m, b]) g.setTransform(-1, 0, 0, 1, W, 0)
  m.fillStyle = '#f2ecea'
  m.fillRect(0, 0, W, H)
  b.fillStyle = '#808080'
  b.fillRect(0, 0, W, H)
  m.strokeStyle = '#ffffff'
  m.globalAlpha = 0.5
  m.lineWidth = 1.5
  rosette(m, W * 0.5, H * 0.62, H * 0.8, 58, 9, 0.12)
  m.globalAlpha = 1
  b.strokeStyle = '#1c1c1c'
  b.lineWidth = 2.4
  rosette(b, W * 0.5, H * 0.62, H * 0.8, 58, 9, 0.12)
  m.fillStyle = '#2b2422'
  m.fillRect(0, 84, W, 168)
  b.fillStyle = '#707070'
  b.fillRect(0, 84, W, 168)
  m.fillStyle = '#fff6e4'
  b.fillStyle = '#ffffff'
  for (const g of [m, b]) {
    mark(g, W / 2 - 92, H * 0.62 - 92, 184)
  }
  return [cm, cb]
}

function coin() {
  const S = 768
  const [cm, m] = canvas(S, S)
  const [cb, b] = canvas(S, S)
  m.fillStyle = '#e0bd80'
  m.fillRect(0, 0, S, S)
  b.fillStyle = '#606060'
  b.fillRect(0, 0, S, S)
  b.strokeStyle = '#e8e8e8'
  b.lineWidth = 26
  b.beginPath()
  b.arc(S / 2, S / 2, S * 0.455, 0, 7)
  b.stroke()
  b.strokeStyle = '#252525'
  b.lineWidth = 2.4
  rosette(b, S / 2, S / 2, S * 0.34, 26, 12, 0.08)
  b.fillStyle = '#606060'
  b.beginPath()
  b.arc(S / 2, S / 2, S * 0.2, 0, 7)
  b.fill()
  b.fillStyle = '#ffffff'
  mark(b, S / 2 - 70, S / 2 - 82, 164)
  return [cm, cb]
}

/** Each returns [colour, bump]. */
export const PAINTERS = [...FINISHES.map((f, i) => () => card(f, i)), back, coin]
