import { useEffect, useRef } from 'react'

export type Mood = 'idle' | 'think' | 'type'
const MOODS = { idle: { speed: 0.14, depth: 0.16, glow: 0.55 }, think: { speed: 1.15, depth: 0.34, glow: 1 }, type: { speed: 0.5, depth: 0.22, glow: 0.8 } }
const LINES = 44
const POINTS = 221

// The graphics chip computes every point itself: one draw call, no data sent per frame.
const VERT = `#version 300 es
uniform vec3 u; // time, depth, glow
out vec4 c;
void main() {
  float k = float(gl_InstanceID) / ${LINES - 1}.0;
  float f = float(gl_VertexID) / ${POINTS - 1}.0 * 6.2831853;
  float r = 0.7 * (0.24 + 0.76 * k) * (1.0 + u.y * sin(7.0 * f + k * 5.0 + u.x) + u.y * 0.5 * cos(12.0 * f - k * 7.0 - u.x * 0.7));
  float a = f + u.x * 0.05;
  gl_Position = vec4(cos(a) * r, -sin(a) * r, 0.0, 1.0);
  // Wine in the middle, gold at the rim.
  c = vec4(mix(vec3(0.745, 0.329, 0.439), vec3(0.902, 0.8, 0.612), k), 1.0) * (0.25 + 0.6 * k) * u.z;
}`
const FRAG = `#version 300 es
precision mediump float;
in vec4 c;
out vec4 o;
void main() { o = c; }`

function setup(c: HTMLCanvasElement) {
  const g = c.getContext('webgl2', { antialias: true, premultipliedAlpha: true, depth: false, powerPreference: 'low-power' })
  if (!g) return null
  const p = g.createProgram()
  for (const [type, src] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]] as const) {
    const s = g.createShader(type)!
    g.shaderSource(s, src)
    g.compileShader(s)
    g.attachShader(p, s)
  }
  g.linkProgram(p)
  g.useProgram(p)
  g.enable(g.BLEND)
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
  const u = g.getUniformLocation(p, 'u')
  return (t: number, depth: number, glow: number) => {
    g.viewport(0, 0, c.width, c.height)
    g.clear(g.COLOR_BUFFER_BIT)
    g.uniform3f(u, t, depth, glow)
    g.drawArraysInstanced(g.LINE_STRIP, 0, POINTS, LINES)
  }
}

/** The engraved card pattern as a living drawing. It breathes faster while Mivo AI works. */
export function Rosette({ mood, animate }: { mood: Mood; animate: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const want = useRef(mood)
  want.current = mood
  useEffect(() => {
    const c = ref.current!
    let draw: ReturnType<typeof setup> | undefined
    let raf = 0
    let last = 0
    let t = 2
    const s = { ...MOODS.idle }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const m = MOODS[want.current]
      const k = 1 - Math.exp(-3.2 * dt)
      s.speed += (m.speed - s.speed) * k
      s.depth += (m.depth - s.depth) * k
      s.glow += (m.glow - s.glow) * k
      t += dt * s.speed * 2
      draw!(t, s.depth, s.glow)
    }
    const fit = () => {
      if (!draw) return
      // Hairlines behind text: one pixel per CSS pixel is enough, smoothing does the rest.
      c.width = c.height = Math.min(1200, c.clientWidth)
      draw(t, s.depth, s.glow)
    }
    // Nothing is set up before the section comes near.
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf)
        if (!e.isIntersecting) return
        if (draw === undefined) {
          draw = setup(c)
          fit()
        }
        if (draw && animate) raf = requestAnimationFrame(loop)
      },
      { rootMargin: '120px' },
    )
    const ro = new ResizeObserver(fit)
    io.observe(c)
    ro.observe(c)
    return () => {
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [animate])
  return <canvas className="rosette" ref={ref} aria-hidden="true" />
}
