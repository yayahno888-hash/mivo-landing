import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import type Lenis from 'lenis'
import { Icon } from '../icons'
import { STORIES } from './content'

const KEY = 'mivo-seen'
type Spot = { story: number; slide: number; dir: number }

/** Row of story circles. A tap opens the full-screen viewer out of the circle. */
export function Stories({ animate, lenis, onJump }: { animate: boolean; lenis: RefObject<Lenis | null>; onJump: (hash: string) => void }) {
  const [spot, setSpot] = useState<Spot | null>(null)
  const [seen, setSeen] = useState<string[]>([])
  const rail = useRef<HTMLDivElement>(null)
  useEffect(() => {
    try {
      setSeen(JSON.parse(localStorage.getItem(KEY) ?? '[]'))
    } catch {
      // Unreadable storage just means: nothing seen yet.
    }
  }, [])
  const id = spot && STORIES[spot.story].id
  useEffect(() => {
    if (!id || seen.includes(id)) return
    const next = [...seen, id]
    setSeen(next)
    localStorage.setItem(KEY, JSON.stringify(next))
  }, [id])
  const circle = (i: number) => rail.current!.children[i] as HTMLElement

  return (
    <>
      <div className="rail" ref={rail} role="group" aria-label="Storys">
        {STORIES.map((s, i) => (
          <button key={s.id} type="button" className={seen.includes(s.id) ? 'is-seen' : ''} style={{ '--i': i } as CSSProperties} aria-haspopup="dialog" onClick={() => setSpot({ story: i, slide: 0, dir: 1 })}>
            <span className={`rail-ring c-${s.id}`}>
              <span aria-hidden="true">{s.cover}</span>
            </span>
            {s.name}
          </button>
        ))}
      </div>
      {spot && (
        <Viewer
          spot={spot}
          setSpot={setSpot}
          animate={animate}
          circle={circle}
          lenis={lenis}
          onClosed={(hash) => {
            const back = circle(spot.story)
            setSpot(null)
            if (hash) onJump(hash)
            else back.focus({ preventScroll: true })
          }}
        />
      )}
    </>
  )
}

type ViewerProps = { spot: Spot; setSpot: (s: Spot) => void; animate: boolean; circle: (i: number) => HTMLElement; lenis: RefObject<Lenis | null>; onClosed: (hash?: string) => void }

function Viewer({ spot, setSpot, animate, circle, lenis, onClosed }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [play, setPlay] = useState(true)
  const [held, setHeld] = useState(false)
  const down = useRef<{ x: number; y: number; t: number } | null>(null)
  const closing = useRef(false)
  const { story, slide, dir } = spot

  /** Where the viewer has to sit to look like the circle. */
  const small = () => {
    const a = box.current!.getBoundingClientRect()
    const c = circle(story).querySelector('.rail-ring')!.getBoundingClientRect()
    return {
      transform: `translate(${c.left + c.width / 2 - a.left - a.width / 2}px, ${c.top + c.height / 2 - a.top - a.height / 2}px) scale(${c.width / a.width}, ${c.height / a.height})`,
      borderRadius: '50%',
      opacity: 0.2,
    }
  }
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    const l = lenis.current
    l?.stop()
    document.documentElement.classList.add('no-scroll')
    if (animate) box.current!.animate([small(), { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' })
    return () => {
      l?.start()
      document.documentElement.classList.remove('no-scroll')
    }
  }, [])

  const close = (hash?: string) => {
    if (closing.current) return
    closing.current = true
    const end = () => {
      dialog.current?.close()
      // Scrolling has to work again before a link can jump.
      lenis.current?.start()
      document.documentElement.classList.remove('no-scroll')
      onClosed(hash)
    }
    if (!animate) return end()
    dialog.current!.classList.add('is-closing')
    const from = box.current!.style.transform || 'none'
    box.current!.style.transform = ''
    box.current!.animate([{ transform: from, opacity: 1 }, small()], { duration: 280, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' }).onfinish = end
  }
  const goStory = (n: number) => {
    if (n >= STORIES.length) return close()
    if (n >= 0) setSpot({ story: n, slide: 0, dir: n > story ? 1 : -1 })
  }
  const next = () => (slide < STORIES[story].slides.length - 1 ? setSpot({ ...spot, slide: slide + 1 }) : goStory(story + 1))
  const prev = () => (slide > 0 ? setSpot({ ...spot, slide: slide - 1 }) : goStory(story - 1))

  const up = (e: PointerEvent) => {
    const d = down.current
    down.current = null
    setHeld(false)
    if (!d || closing.current) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (dy > 110 && dy > Math.abs(dx)) return close()
    box.current!.style.transform = ''
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) return goStory(story + (dx < 0 ? 1 : -1))
    // A short tap turns the page. A long press only pauses.
    if (Math.hypot(dx, dy) > 12 || e.timeStamp - d.t > 280) return
    const r = box.current!.getBoundingClientRect()
    if (e.clientX < r.left + r.width * 0.32) prev()
    else next()
  }
  const auto = animate && play
  const now = STORIES[story].slides[slide]

  return (
    <dialog
      ref={dialog}
      className="sv"
      aria-label="Storys"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => e.target === dialog.current && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') next()
        if (e.key === 'ArrowLeft') prev()
      }}
    >
      <p className="sr" role="status">
        {now.title} {now.text}
      </p>
      <button type="button" className="sv-side" aria-label="Zurück" disabled={!story && !slide} onClick={prev}>
        <Icon name="send" style={{ transform: 'scaleX(-1)' }} />
      </button>
      <div
        className={`sv-box${held ? ' is-held' : ''}`}
        ref={box}
        onPointerDown={(e) => {
          if ((e.target as Element).closest('button, a')) return
          down.current = { x: e.clientX, y: e.clientY, t: e.timeStamp }
          e.currentTarget.setPointerCapture(e.pointerId)
          setHeld(true)
        }}
        onPointerMove={(e) => {
          const d = down.current
          if (!d) return
          const dy = e.clientY - d.y
          if (dy > 12 && dy > Math.abs(e.clientX - d.x)) box.current!.style.transform = `translateY(${dy}px) scale(${1 - Math.min(0.16, dy / 2600)})`
        }}
        onPointerUp={up}
        onPointerCancel={() => {
          down.current = null
          setHeld(false)
          box.current!.style.transform = ''
        }}
      >
        {/* Stories are the sides of a cube: the next one turns in from the right. */}
        {STORIES.map((s, i) => {
          const d = i - story
          if (Math.abs(d) > 1) return null
          const n = d ? 0 : slide
          const p = s.slides[n]
          const hinge = d ? d : dir
          return (
            <section key={s.id} className={`sv-face${d ? '' : ' is-front'}`} inert={d !== 0} style={{ transform: `translateX(${d * 100}%) rotateY(${d * 90}deg)`, transformOrigin: hinge > 0 ? '0 50%' : '100% 50%' }}>
              <div key={n} className={`slide ${p.tone}${d ? '' : ' is-now'}`}>
                <div className="st-art" aria-hidden="true">
                  {p.art(!d)}
                </div>
                <h2>{p.title}</h2>
                <p>{p.text}</p>
                {p.link && (
                  <button type="button" className="btn sv-link" onClick={() => close(p.link![0])}>
                    {p.link[1]}
                  </button>
                )}
              </div>
              <div className={`sv-top on-${p.tone}`}>
                <div className="sv-prog" aria-hidden="true">
                  {s.slides.map((_, k) => (
                    <span key={k}>
                      <i
                        key={`${k === n}${auto}${d}`}
                        className={k < n || (k === n && !auto && !d) ? 'full' : k === n && !d ? 'run' : ''}
                        style={{ animationPlayState: held ? 'paused' : 'running' }}
                        onAnimationEnd={next}
                      />
                    </span>
                  ))}
                </div>
                <span className={`rail-ring c-${s.id}`}>
                  <span aria-hidden="true">{s.cover}</span>
                </span>
                <b>{s.name}</b>
                {animate && (
                  <button type="button" aria-label={play ? 'Anhalten' : 'Abspielen'} onClick={() => setPlay(!play)}>
                    <Icon name={play ? 'pause' : 'play'} size={26} />
                  </button>
                )}
                <button type="button" aria-label="Schließen" onClick={() => close()}>
                  <Icon name="plus" size={30} style={{ transform: 'rotate(45deg)' }} />
                </button>
              </div>
            </section>
          )
        })}
      </div>
      <button type="button" className="sv-side" aria-label="Weiter" onClick={next}>
        <Icon name="send" />
      </button>
    </dialog>
  )
}
