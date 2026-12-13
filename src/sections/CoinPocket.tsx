import { useEffect, useRef } from 'react'

type Coin = { x: number; y: number; px: number; py: number; r: number; a: number; sx: number; sy: number; out: boolean }

// The pocket outline in shares of the canvas, clockwise.
const SHAPE = [[0.07, 0.2], [0.93, 0.2], [0.93, 0.74], [0.5, 0.96], [0.07, 0.74]]

/** A pocket filled with real coins: one coin per month, and the coin grows with the monthly amount. */
export function CoinPocket({ count, share, animate, run }: { count: number; share: number; animate: boolean; run: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const want = useRef({ count, share })
  want.current = { count, share }
  const kick = useRef(() => {})

  useEffect(() => {
    if (!run) return
    const c = ref.current!
    const g = c.getContext('2d')!
    const coin = drawCoin()
    const coins: Coin[] = []
    const mouse = { x: -999, y: -999 }
    let w = 0
    let h = 0
    let raf = 0
    let last = 0
    let rest = 0
    let tickNo = 0
    let pouch: HTMLCanvasElement | null = null
    let wait = 0
    let shown = true

    const fit = () => {
      const d = Math.min(devicePixelRatio || 1, 2)
      const nw = c.clientWidth
      if (nw === w) return
      for (const o of coins) for (const k of ['x', 'y', 'px', 'py', 'r'] as const) o[k] *= nw / (w || nw)
      w = nw
      h = c.clientHeight
      c.width = w * d
      c.height = h * d
      pouch = document.createElement('canvas')
      pouch.width = c.width
      pouch.height = c.height
      const pg = pouch.getContext('2d')!
      pg.setTransform(d, 0, 0, d, 0, 0)
      paintPouch(pg)
      g.setTransform(d, 0, 0, d, 0, 0)
    }
    const step = () => {
      const { count: n, share: s } = want.current
      // The whole goal always fills about the same area, however it is split.
      const r = Math.min(w * 0.17, Math.sqrt((s * w * h * 0.3) / Math.PI))
      const alive = coins.filter((o) => !o.out).length
      if (alive > n) coins.find((o) => !o.out)!.out = true
      if (alive < n && --wait <= 0) {
        const x = w * (0.42 + 0.16 * Math.abs(Math.sin(coins.length * 2.4 + alive)))
        coins.push({ x, y: -r, px: x + (alive % 3) - 1, py: -r - 4, r, a: alive, sx: 0, sy: 0, out: false })
        wait = n > 30 ? 1 : 4
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const o = coins[i]
        o.r += ((o.out ? 0 : r) - o.r) * 0.16
        if (o.out && o.r < 1) {
          coins.splice(i, 1)
          continue
        }
        // The limit keeps coins that grow inside the pile from being shot out of it.
        const top = w * 0.022
        const cap = (v: number) => Math.max(-top, Math.min(top, v * 0.985))
        // A light pull to the middle heaps them up instead of lining the walls.
        const vx = cap(o.x - o.px) + (w / 2 - o.x) * 0.0007
        const vy = cap(o.y - o.py)
        o.px = o.x
        o.py = o.y
        o.x += vx
        o.y += vy + h * 0.0011
        o.a += vx / o.r
      }
      for (let k = 0; k < 8; k++) {
        for (let i = 0; i < coins.length; i++) {
          const a = coins[i]
          for (let j = i + 1; j < coins.length; j++) {
            const b = coins[j]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const min = a.r + b.r
            const q = dx * dx + dy * dy
            if (q >= min * min || q === 0) continue
            const l = Math.sqrt(q)
            const f = ((min - l) / l) * 0.5
            a.x -= dx * f
            a.y -= dy * f
            b.x += dx * f
            b.y += dy * f
          }
          const mx = a.x - mouse.x
          const my = a.y - mouse.y
          const ml = Math.hypot(mx, my)
          const reach = a.r + 26
          if (ml < reach && ml > 0) {
            a.x += (mx / ml) * (reach - ml) * 0.3
            a.y += (my / ml) * (reach - ml) * 0.3
          }
          // Every wall except the opening on top. The side walls go on above it.
          for (let e = 1; e < SHAPE.length; e++) {
            const [x1, y1] = SHAPE[e]
            const [x2, y2] = SHAPE[(e + 1) % SHAPE.length]
            const ex = (x2 - x1) * w
            const ey = (y2 - y1) * h
            const el = Math.hypot(ex, ey)
            const dist = ((a.y - y1 * h) * ex - (a.x - x1 * w) * ey) / el
            const gap = a.r + w * 0.012 - dist
            if (gap > 0) {
              a.x -= (ey / el) * gap
              a.y += (ex / el) * gap
            }
          }
        }
      }
      for (const o of coins) {
        // Friction, so the pile comes to rest.
        o.px += (o.x - o.px) * 0.012
        o.py += (o.y - o.py) * 0.012
      }
      // Calm means: hardly anything has moved within the last 40 steps.
      if (++tickNo % 40) return
      let move = alive === n ? 0 : 99
      for (const o of coins) {
        move = Math.max(move, Math.abs(o.x - o.sx) + Math.abs(o.y - o.sy))
        o.sx = o.x
        o.sy = o.y
      }
      rest = move < 0.7 ? rest + 1 : 0
    }
    const outline = (g: CanvasRenderingContext2D, inset: number) => {
      g.beginPath()
      SHAPE.forEach(([x, y], i) => {
        const X = (0.5 + (x - 0.5) * (1 - inset)) * w
        const Y = (0.58 + (y - 0.58) * (1 - inset)) * h
        if (i) g.lineTo(X, Y)
        else g.moveTo(X, Y)
      })
      g.closePath()
    }
    // The pocket never changes, so it is painted once per size.
    const paintPouch = (g: CanvasRenderingContext2D) => {
      g.lineJoin = 'round'
      // Leather, then the dark inside.
      outline(g, -0.085)
      const skin = g.createLinearGradient(0, 0, w, h)
      skin.addColorStop(0, '#8d4355')
      skin.addColorStop(1, '#5f2534')
      g.fillStyle = skin
      g.strokeStyle = skin
      g.lineWidth = w * 0.04
      g.stroke()
      g.fill()
      outline(g, -0.085)
      g.setLineDash([w * 0.02, w * 0.014])
      g.lineWidth = Math.max(2, w * 0.005)
      g.strokeStyle = '#e6cc9c'
      g.stroke()
      g.setLineDash([])
      outline(g, 0)
      const deep = g.createLinearGradient(0, h * 0.2, 0, h)
      deep.addColorStop(0, '#1d0b11')
      deep.addColorStop(0.35, '#3b1a23')
      deep.addColorStop(1, '#4a1f2b')
      g.fillStyle = deep
      g.fill()
    }
    const draw = () => {
      g.clearRect(0, 0, w, h)
      g.drawImage(pouch!, 0, 0, w, h)
      for (const o of coins) {
        g.save()
        g.translate(o.x, o.y)
        g.fillStyle = '#12060a66'
        g.beginPath()
        g.arc(o.r * 0.07, o.r * 0.12, o.r, 0, 7)
        g.fill()
        g.rotate(o.a)
        g.drawImage(coin[0], -o.r, -o.r, o.r * 2, o.r * 2)
        g.rotate(-o.a)
        g.drawImage(coin[1], -o.r, -o.r, o.r * 2, o.r * 2)
        g.restore()
      }
    }
    const loop = (now: number) => {
      const dt = Math.min(50, now - last)
      last = now
      lag += dt
      for (; lag > 8; lag -= 8.34) step()
      draw()
      raf = shown && rest < 2 ? requestAnimationFrame(loop) : 0
    }
    let lag = 0
    const wake = () => {
      fit()
      rest = 0
      if (!animate) {
        // Without motion the pile is simply there.
        for (let i = 0; i < 1200 && rest < 2; i++) step()
        draw()
      } else if (!raf && shown) {
        last = performance.now()
        raf = requestAnimationFrame(loop)
      }
    }
    kick.current = wake
    const move = (e: PointerEvent) => {
      if (!animate) return
      const b = c.getBoundingClientRect()
      mouse.x = e.clientX - b.left
      mouse.y = e.clientY - b.top
      wake()
    }
    const leave = () => (mouse.x = mouse.y = -999)
    const io = new IntersectionObserver(([e]) => {
      shown = e.isIntersecting
      if (shown) wake()
    })
    const ro = new ResizeObserver(wake)
    io.observe(c)
    ro.observe(c)
    c.addEventListener('pointermove', move)
    c.addEventListener('pointerleave', leave)
    c.addEventListener('pointercancel', leave)
    return () => {
      cancelAnimationFrame(raf)
      kick.current = () => {}
      io.disconnect()
      ro.disconnect()
      c.removeEventListener('pointermove', move)
      c.removeEventListener('pointerleave', leave)
      c.removeEventListener('pointercancel', leave)
    }
  }, [animate, run])

  useEffect(() => kick.current(), [count, share])
  return <canvas ref={ref} className="pocket-canvas" aria-hidden="true" />
}

/** Two layers: the engraving turns with the coin, the light stays where it is. */
function drawCoin() {
  const S = 320
  const make = (f: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas')
    c.width = c.height = S
    const g = c.getContext('2d')!
    g.translate(S / 2, S / 2)
    f(g)
    return c
  }
  const R = S / 2 - 2
  const face = make((g) => {
    g.fillStyle = '#c99f5f'
    g.beginPath()
    g.arc(0, 0, R, 0, 7)
    g.fill()
    g.strokeStyle = '#7d5828'
    g.lineWidth = 5
    for (let i = 0; i < 72; i++) {
      g.rotate((Math.PI * 2) / 72)
      g.beginPath()
      g.moveTo(R * 0.93, 0)
      g.lineTo(R, 0)
      g.stroke()
    }
    g.lineWidth = 6
    g.beginPath()
    g.arc(0, 0, R * 0.86, 0, 7)
    g.stroke()
    g.lineWidth = 1.6
    for (let k = 0; k < 9; k++) {
      g.beginPath()
      for (let a = 0; a <= 180; a++) {
        const t = (a / 180) * Math.PI * 2
        const r = R * (0.56 + k * 0.03) * (1 + 0.05 * Math.sin(12 * t + k * 0.7))
        g.lineTo(Math.cos(t) * r, Math.sin(t) * r)
      }
      g.stroke()
    }
    g.transform(1, 0, -0.3, 1, 0, 0)
    for (const [o, col] of [[4, '#fbe4b4'], [0, '#69451c']] as const) {
      g.fillStyle = col
      for (const [x, y, l] of [[-58, -50, 100], [-14, -50, 100], [30, -30, 80]]) {
        g.beginPath()
        g.roundRect(x + o, y + o, 28, l, 14)
        g.fill()
      }
    }
  })
  const light = make((g) => {
    const l = g.createRadialGradient(-R * 0.4, -R * 0.5, 0, 0, 0, R * 1.05)
    l.addColorStop(0, '#fff6dcd0')
    l.addColorStop(0.35, '#ffeec42e')
    l.addColorStop(0.7, '#7a4a1800')
    l.addColorStop(1, '#4a2a0c9c')
    g.fillStyle = l
    g.beginPath()
    g.arc(0, 0, R, 0, 7)
    g.fill()
  })
  return [face, light] as const
}
