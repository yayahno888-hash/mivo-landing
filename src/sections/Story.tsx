import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Icon } from '../icons'
import { STORIES } from '../stories/content'
import { Title } from '../Title'

const SLIDES = STORIES[0].slides
const LAST = SLIDES.length - 1

export function Story({ animate }: { animate: boolean }) {
  const root = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState(0)
  const [play, setPlay] = useState(true)
  const [held, setHeld] = useState(false)
  const [visible, setVisible] = useState(false)
  const down = useRef({ x: 0, t: 0 })

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.55 })
    io.observe(root.current!)
    return () => io.disconnect()
  }, [])

  const go = (i: number) => setAt(Math.max(0, Math.min(LAST, i)))
  const auto = animate && play
  const runs = auto && visible && !held
  const ended = () => {
    if (at < LAST) setAt(at + 1)
    else setPlay(false)
  }
  return (
    <section className="story" id="story" aria-roledescription="Karussell" aria-label="Dein Monat als Story">
      <div className="story-head">
        <Title text="Dein Monat als Story." />
        <p>Statt Kontoauszug: fünf Bilder, die zeigen, was los war.</p>
      </div>
      <div
        className="story-stage"
        ref={root}
        onPointerDown={(e) => {
          down.current = { x: e.clientX, t: e.timeStamp }
          setHeld(true)
        }}
        onPointerUp={(e) => {
          setHeld(false)
          const dx = e.clientX - down.current.x
          if (Math.abs(dx) > 40) go(at + (dx < 0 ? 1 : -1))
          // A short tap turns the page: left third back, the rest forward. A long press only pauses.
          else if (e.timeStamp - down.current.t < 260) {
            const r = e.currentTarget.querySelector('.st.is-now')!.getBoundingClientRect()
            go(at + (e.clientX < r.left + r.width * 0.33 ? -1 : 1))
          }
        }}
        onPointerCancel={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
      >
        {SLIDES.map((s, i) => {
          const d = i - at
          return (
            <article
              key={s.tone}
              className={`st ${s.tone}${d ? '' : ' is-now'}`}
              aria-hidden={d !== 0}
              style={{ '--d': d, '--far': Math.abs(d), zIndex: 9 - Math.abs(d) } as CSSProperties}
            >
              <div className="st-art" aria-hidden="true">
                {s.art(d === 0 && visible)}
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </article>
          )
        })}
      </div>
      <div className="story-ctl">
        <button type="button" className="st-btn" aria-label="Zurück" disabled={at === 0} onClick={() => go(at - 1)}>
          <Icon name="send" style={{ transform: 'scaleX(-1)' }} />
        </button>
        <div className="st-prog">
          {SLIDES.map((s, i) => (
            <button key={s.tone} type="button" aria-label={`Bild ${i + 1} von ${SLIDES.length}`} aria-current={i === at} onClick={() => go(i)}>
              <span>
                <i
                  key={`${i === at}${auto}`}
                  className={i < at || (i === at && !auto) ? 'full' : i === at ? 'run' : ''}
                  style={{ animationPlayState: runs ? 'running' : 'paused' }}
                  onAnimationEnd={ended}
                />
              </span>
            </button>
          ))}
        </div>
        {animate && (
          <button
            type="button"
            className="st-btn"
            aria-label={play ? 'Anhalten' : 'Abspielen'}
            onClick={() => {
              if (!play && at === LAST) setAt(0)
              setPlay(!play)
            }}
          >
            <Icon name={play ? 'pause' : 'play'} />
          </button>
        )}
        <button type="button" className="st-btn" aria-label="Weiter" disabled={at === LAST} onClick={() => go(at + 1)}>
          <Icon name="send" />
        </button>
      </div>
      <p className="con-note">Beispieldaten. Teil des Konzepts.</p>
    </section>
  )
}
