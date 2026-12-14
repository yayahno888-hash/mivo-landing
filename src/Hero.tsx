import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import type Lenis from 'lenis'
import type { SceneState } from './scene/scene'
import { PhoneApp } from './phone/PhoneApp'
import { Icon } from './icons'
import { Stories } from './stories/Stories'

const CARDS = [
  { name: 'Bordeaux', text: 'Für jeden Tag. Sammelt Cashback in deinen drei Kategorien.' },
  { name: 'Gold', text: 'Für Ziele. Rundet Einkäufe auf und füllt dein Pocket.' },
  { name: 'Graphit', text: 'Für Onlinekäufe. Nach dem Bezahlen sperrt sie sich von selbst.' },
]
/** How far the phone sits below the headline on portrait screens. The posters show the same. */
const LIFT = 2.85
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const ramp = (v: number, a: number, b: number) => clamp((v - a) / (b - a))

/** Scroll stops in screen heights: card stack finished, single card finished, end of the pinned stage. */
const STOPS = { land: { stack: 3.1, from: 3.5, to: 6.9, end: 7.1 }, port: { stack: 3.2, from: 3.6, to: 6.7, end: 6.9 } }
const SOLO = [
  { at: 0.27, title: 'Graviert statt bedruckt.', text: 'Das Muster sitzt im Metall. Du spürst es mit dem Daumen, und jede der drei Karten hat ihr eigenes.' },
  { at: 0.57, title: 'Die Rückseite verrät nichts.', text: 'Nummer und Prüfziffer zeigt nur deine App. Liegt die Karte offen auf dem Tisch, sieht niemand etwas.' },
  { at: 0.9, title: 'Verlegt? Einfach ausschalten.', text: 'Ein Tipp sperrt die Karte. Findest du sie in der Jackentasche wieder, schaltest du sie genauso wieder ein.' },
]

const words = (line: string, from: number) =>
  line.split(' ').map((w, i) => (
    <span className="w" key={i}>
      <span style={{ '--i': from + i } as CSSProperties}>{w}</span>{' '}
    </span>
  ))

export function Hero({ animate, lenis, onJump }: { animate: boolean; lenis: RefObject<Lenis | null>; onJump: (hash: string) => void }) {
  const section = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const display = useRef<HTMLDivElement>(null)
  const intro = useRef<HTMLDivElement>(null)
  const outro = useRef<HTMLDivElement>(null)
  const st = useRef<SceneState>({ p: 0, q: 0, locked: false, lift: 0, mx: 0, my: 0, engaged: false, selected: 0, animate })
  const [ready, setReady] = useState(false)
  const [flat, setFlat] = useState(false)
  const [usable, setUsable] = useState(true)
  const [card, setCard] = useState(0)
  const [locked, setLocked] = useState(false)
  const solo = useRef<(HTMLDivElement | null)[]>([])
  st.current.animate = animate
  st.current.selected = card
  st.current.locked = locked

  useEffect(() => {
    let dead = false
    let stop = () => {}
    const el = stage.current!

    const start = async () => {
      // The poster holds the stage. Files load and the cards are painted in the background first.
      if (document.readyState !== 'complete') await new Promise((go) => addEventListener('load', go, { once: true }))
      if (dead) return
      const { createScene, paintSurfaces } = await import('./scene/scene')
      const surfaces = await paintSurfaces()
      if (dead) return
      // Starting the GPU would make the entrance stutter, so it waits for the end, or for the first scroll, tap or key.
      await new Promise<void>((go) => {
        const signs = ['scroll', 'pointerdown', 'keydown']
        const now = () => {
          signs.forEach((s) => removeEventListener(s, now))
          clearTimeout(id)
          go()
        }
        const moving = st.current.animate && document.documentElement.dataset.again === undefined
        const id = setTimeout(now, moving ? Math.max(0, 1700 - performance.now()) : 0)
        signs.forEach((s) => addEventListener(s, now, { passive: true, once: true }))
        if (scrollY > 40) now()
      })
      if (dead) return
      const scene = await createScene(canvas.current!, display.current!, surfaces)
      if (dead) return scene.dispose()
      let raf = 0
      let due = false
      let lastY = 0
      let moved = 0
      let visible = true
      let last = performance.now()
      let slow = 0
      let times: number[] = []
      let frames = 0
      let portrait = false
      let vh = 1

      const fit = () => {
        const r = el.getBoundingClientRect()
        portrait = r.width / r.height < 0.9
        vh = r.height
        scene.resize(r.width, r.height)
      }
      // Panels only change during part of the way. Skip the rest.
      let drawn = ''
      const read = () => {
        const s = st.current
        const stop = portrait ? STOPS.port : STOPS.land
        let y = Math.max(0, -section.current!.getBoundingClientRect().top / vh)
        // Without motion the scene only ever shows its resting states.
        if (!s.animate) {
          const rest = [0, ...(portrait ? [1] : []), stop.stack, ...SOLO.map((x) => stop.from + (stop.to - stop.from) * x.at)]
          y = rest.reduce((m, v) => (Math.abs(v - y) < Math.abs(m - y) ? v : m))
        }
        s.p = portrait ? ramp(y, 1.3, 3.1) : ramp(y, 0.2, 3)
        s.q = ramp(y, stop.from, stop.to)
        s.lift = portrait ? LIFT * (1 - ramp(y, 0, 0.75)) : 0
        const key = `${y}|${portrait}|${s.p < 0.12}`
        if (key === drawn) return
        drawn = key
        const gone = portrait ? ramp(y, 0.06, 0.55) : ramp(s.p, 0.08, 0.26)
        const come = ramp(s.p, 0.46, 0.68) * (1 - ramp(s.q, 0.01, 0.08))
        SOLO.forEach((x, i) => {
          const last = i === SOLO.length - 1
          const on = ramp(s.q, x.at - 0.15, x.at - 0.08) * (last ? 1 : 1 - ramp(s.q, x.at + 0.08, x.at + 0.14))
          const el = solo.current[i]!
          el.style.opacity = String(on)
          el.style.transform = `translate3d(0,${(s.q < x.at ? 1 : -1) * (1 - on) * 46}px,0)`
          el.dataset.on = String(on > 0.5)
        })
        intro.current!.style.opacity = String(1 - gone)
        intro.current!.style.transform = `translate3d(0,${-gone * 60}px,0)`
        intro.current!.style.visibility = gone > 0.98 ? 'hidden' : 'visible'
        outro.current!.style.opacity = String(come)
        outro.current!.style.transform = `translate3d(0,${(1 - come) * 50}px,0)`
        outro.current!.dataset.on = String(come > 0.5)
        setUsable(s.p < 0.12)
      }
      const loop = (now: number) => {
        if (!visible) return
        raf = requestAnimationFrame(loop)
        const dt = (now - last) / 1000
        last = now
        // Until the poster is gone the scene holds the poster's pose. Then it catches up with the scroll.
        if (now < hold) {
          scene.frame(0, still)
          return
        }
        read()
        scene.frame(dt, st.current)
        // Every 50 frames: if many took clearly longer than this screen allows, draw with fewer pixels.
        if (++frames < 120 || dt > 0.2) return
        // Changing the resolution costs a visible pause, so it waits until the page stands still.
        if (due) {
          if (scrollY !== lastY) {
            lastY = scrollY
            moved = now
          }
          if (now - moved < 500) return
          due = false
          frames = 0
          scene.soften()
          return
        }
        times.push(dt)
        if (times.length < 50) return
        times.sort((a, b) => a - b)
        const best = Math.max(times[5], 1 / 144)
        const mean = times.reduce((a, b) => a + b) / times.length
        slow = (mean > best * 1.3 && mean > 0.0105) || mean > 0.021 ? slow + 1 : 0
        times = []
        if (slow < 2) return
        due = true
        lastY = scrollY
        moved = now
        slow = 0
      }
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting
        cancelAnimationFrame(raf)
        last = performance.now()
        if (visible) raf = requestAnimationFrame(loop)
      })
      io.observe(el)
      const ro = new ResizeObserver(fit)
      ro.observe(el)
      const move = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        st.current.mx = (e.clientX / innerWidth) * 2 - 1
        st.current.my = 1 - (e.clientY / innerHeight) * 2
      }
      addEventListener('pointermove', move, { passive: true })
      fit()
      const still: SceneState = { ...st.current, p: 0, q: 0, mx: 0, my: 0, engaged: false, lift: portrait ? LIFT : 0, animate: false }
      const hold = st.current.animate ? performance.now() + 420 : 0
      raf = requestAnimationFrame(loop)
      setReady(true)
      stop = () => {
        cancelAnimationFrame(raf)
        io.disconnect()
        ro.disconnect()
        removeEventListener('pointermove', move)
        scene.dispose()
      }
    }
    start().catch((e) => {
      console.warn('3D scene unavailable, showing flat phone.', e)
      if (dead) return
      setFlat(true)
      setReady(true)
    })
    return () => {
      dead = true
      stop()
    }
  }, [])

  // Keyboard users who tab into the second panel are taken to it.
  const reveal = (panel: HTMLElement, name: 'stack' | 'to') => {
    if (flat || panel.dataset.on === 'true') return
    const h = stage.current!.offsetHeight
    const y = scrollY + section.current!.getBoundingClientRect().top + STOPS[innerWidth / h < 0.9 ? 'port' : 'land'][name] * h
    if (lenis.current) lenis.current.scrollTo(y)
    else scrollTo({ top: y, behavior: animate ? 'smooth' : 'auto' })
  }
  const engage = (on: boolean) => () => {
    st.current.engaged = on
  }

  return (
    <section className={`hero${flat ? ' is-flat' : ''}${ready ? ' is-ready' : ''}`} ref={section} id="top">
      <div className="stage" ref={stage}>
        <div className="copy copy-intro" ref={intro}>
          <Stories animate={animate} lenis={lenis} onJump={onJump} />
          <h1>
            <span className="line">{words('Dein Geld.', 0)}</span>
            <span className="line">{words('Endlich mit', 2)}</span>
            <span className="line">{words('Gefühl.', 4)}</span>
          </h1>
          <p className="lead">Konto, Karte, Cashback und ein Assistent, der deine Zahlen versteht. In einer App, die du gern öffnest.</p>
          <div className="cta-row">
            <a className="btn btn-gold" href="#warteliste">
              <span className="roll" data-text="Platz sichern">
                <span>Platz sichern</span>
              </span>
            </a>
            <p className="try">Das Telefon ist echt bedienbar. Schick Lena 20 Euro.</p>
          </div>
        </div>
        <div className="display" ref={display} onPointerEnter={engage(true)} onPointerLeave={engage(false)} onFocus={engage(true)} onBlur={engage(false)}>
          <PhoneApp ready={ready} active={flat || usable} />
        </div>
        <div className="poster" aria-hidden="true" />
        <canvas ref={canvas} aria-hidden="true" />
        <div className="copy copy-outro" ref={outro} onFocus={() => reveal(outro.current!, 'stack')}>
          <h2>
            Drei Karten.
            <br />
            Jede kann etwas anderes.
          </h2>
          <div className="finishes" role="radiogroup" aria-label="Karte wählen">
            {CARDS.map((c, i) => (
              <button
                key={c.name}
                type="button"
                role="radio"
                aria-checked={card === i}
                tabIndex={card === i ? 0 : -1}
                onClick={() => setCard(i)}
                onKeyDown={(e) => {
                  const d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? 2 : 0
                  if (!e.key.startsWith('Arrow')) return
                  e.preventDefault()
                  const n = (i + d) % 3
                  setCard(n)
                  ;(e.currentTarget.parentElement!.children[n] as HTMLElement).focus()
                }}
              >
                <i className={`swatch s${i}`} />
                <span className="fin-name">{c.name}</span>
                <span className="fin-text">
                  <span>{c.text}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
        {SOLO.map((x, i) => (
          <div className="copy copy-solo" key={x.title} ref={(el) => void (solo.current[i] = el)} onFocus={() => reveal(solo.current[i]!, 'to')}>
            <h3>{x.title}</h3>
            <p>{x.text}</p>
            {i === 2 && (
              <button type="button" role="switch" aria-checked={!locked} className="lock" onClick={() => setLocked(!locked)}>
                <span className="lock-track">
                  <i />
                </span>
                <span className="lock-text">
                  <span aria-hidden={locked}>Karte ist aktiv</span>
                  <span aria-hidden={!locked}>Karte ist gesperrt</span>
                </span>
              </button>
            )}
          </div>
        ))}
        <span className="scroll-cue" aria-hidden="true">
          <Icon name="down" size={20} />
        </span>
      </div>
    </section>
  )
}
