import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../icons'
import { Odometer, euro } from '../phone/Odometer'
import { Title } from '../Title'
import { useInView } from '../useInView'
import { Rosette, type Mood } from './Rosette'

type QA = { q: string; a: string; view: ReactNode }

const TALKS: QA[] = [
  {
    q: 'Kann ich mir ein Wochenende für 300 € leisten?',
    a: 'Ja. Nach Miete, Abos und Einkäufen bleiben dir diesen Monat 1.995,30 €. Mit dem Wochenende sind es am 31. noch 1.695,30 €.',
    view: <Forecast />,
  },
  {
    q: 'Wofür gebe ich zu viel aus?',
    a: 'Bei Lieferdiensten. 118 € in diesem Monat, 38 € mehr als im November. Alles andere liegt im üblichen Rahmen.',
    view: <Spending />,
  },
  {
    q: 'Welche Abos nutze ich kaum?',
    a: 'Zwei fallen auf. Wähl aus, was weg kann, und du siehst sofort, was dir im Jahr bleibt.',
    view: <Subscriptions />,
  },
]

export function Assistant({ animate }: { animate: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>('0px 0px -35% 0px')
  const [talk, setTalk] = useState<number | null>(null)
  const [mood, setMood] = useState<Mood>('idle')
  const [typed, setTyped] = useState(0)
  const [liked, setLiked] = useState(false)
  const timer = useRef(0)
  const started = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])

  const ask = (i: number) => {
    clearTimeout(timer.current)
    started.current = true
    const text = TALKS[i].a
    setTalk(i)
    setLiked(false)
    setTyped(0)
    if (!animate) {
      setTyped(text.length)
      setMood('idle')
      return
    }
    setMood('think')
    let n = 0
    const tick = () => {
      setMood('type')
      setTyped(++n)
      if (n >= text.length) {
        setMood('idle')
        return
      }
      const pause = /[.,]/.test(text[n - 1]) && text[n] === ' ' ? 150 : 0
      timer.current = window.setTimeout(tick, 20 + Math.random() * 26 + pause)
    }
    timer.current = window.setTimeout(tick, 1300)
  }
  // The first question asks itself, so the section explains itself without a tap.
  useEffect(() => {
    if (seen && !started.current) ask(0)
  }, [seen])

  const now = talk === null ? null : TALKS[talk]
  const done = !!now && typed >= now.a.length

  return (
    <section className="ai-sec" id="mivo-ai">
      <Rosette mood={mood} animate={animate} />
      <div className="ai-left">
        <Title text="Frag dein Geld." />
        <p>Mivo AI kennt deine Buchungen und antwortet mit Zahlen statt mit Ratschlägen. Probier eine Frage.</p>
        <div className="ai-ask">
          {TALKS.map((t, i) => (
            <button key={t.q} type="button" aria-pressed={talk === i} onClick={() => {
                ask(i)
                // On narrow screens the answer sits below the questions: bring it up.
                if (innerWidth <= 960) ref.current!.scrollIntoView({ behavior: animate ? 'smooth' : 'auto' })
              }}>
              <span>{t.q}</span>
              <Icon name="send" size={22} />
            </button>
          ))}
        </div>
      </div>
      <div className="ai-talk" ref={ref}>
        {now && (
          <div key={talk}>
            <p className="say-me">{now.q}</p>
            {mood === 'think' ? (
              <p className="say-think think">
                <span>denkt…</span>
              </p>
            ) : (
              <div className="say-it">
                <p aria-hidden={!done}>
                  {now.a.slice(0, typed)}
                  {!done && <i className="caret" />}
                  {/* Keeps the final height from the start, so nothing jumps while typing. */}
                  <span className="ghost" aria-hidden="true">
                    {now.a.slice(typed)}
                  </span>
                </p>
                <div className={`say-view${done ? ' is-in' : ''}`} inert={!done}>
                  {done ? (
                    now.view
                  ) : (
                    <div className="skel">
                      <i />
                      <i />
                      <i />
                    </div>
                  )}
                </div>
                {done && (
                  <button type="button" className="like" aria-pressed={liked} onClick={() => setLiked(!liked)}>
                    <Icon name="heart" size={22} />
                    {liked ? 'Danke' : 'Hilfreich'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        <p className="sr" role="status">
          {done ? now!.a : ''}
        </p>
      </div>
      <p className="ai-note">Beispieldaten. Mivo AI ist Teil des Konzepts und ersetzt keine Beratung.</p>
    </section>
  )
}

function Forecast() {
  // Balance per day from the 13th to the 31st: before and after the weekend trip.
  return (
    <figure className="fc">
      <svg viewBox="0 0 520 210" role="img" aria-label="Verlauf bis zum 31.: 1.995 Euro ohne, 1.695 Euro mit dem Wochenende">
        <path className="fc-grid" d="M0 40H520M0 110H520M0 180H520" />
        <path className="fc-a" pathLength="1" d="M4 30 C60 34 80 42 120 48 S170 88 210 92 S330 98 380 104 S470 110 500 112" />
        <path className="fc-b" pathLength="1" d="M210 92 C228 94 236 148 262 152 S340 156 380 162 S470 168 500 170" />
        <circle className="fc-dot" cx="500" cy="112" r="6" />
        <circle className="fc-dot gold" cx="500" cy="170" r="7" />
      </svg>
      <figcaption>
        <span>
          <i /> ohne Wochenende <b>1.995,30 €</b>
        </span>
        <span>
          <i className="gold" /> mit Wochenende <b>1.695,30 €</b>
        </span>
      </figcaption>
    </figure>
  )
}

function Spending() {
  const [set, setSet] = useState(false)
  const rows = [
    ['Einkäufe', 240, 235],
    ['Lieferdienste', set ? 80 : 118, 80],
    ['Unterwegs', 70, 74],
  ] as const
  return (
    <div className="bars">
      {rows.map(([n, v, usual], i) => (
        <div key={n} className={i === 1 && !set ? 'hot' : ''}>
          <span>{n}</span>
          <span className="bar">
            <i style={{ transform: `scaleX(${v / 250})` }} />
            <em style={{ left: `${(usual / 250) * 100}%` }} />
          </span>
          <b>{v} €</b>
        </div>
      ))}
      <p>Der Strich zeigt deinen Wert aus dem November.</p>
      <button type="button" className={`act${set ? ' ok' : ''}`} aria-pressed={set} onClick={() => setSet(!set)}>
        <span className="act-swap">
          <span aria-hidden={set}>Limit bei 80 € setzen</span>
          <span aria-hidden={!set}>
            <Icon name="check" size={22} /> Limit gesetzt
          </span>
        </span>
      </button>
    </div>
  )
}

const SUBS = [
  { id: 'fit', name: 'Fitnessstudio', note: 'Zuletzt vor 7 Wochen', cents: 2490 },
  { id: 'video', name: 'Videoabo', note: 'Zwei Folgen seit Oktober', cents: 1299 },
  { id: 'musik', name: 'Musikabo', note: 'Jeden Tag', cents: 1099 },
]

function Subscriptions() {
  const [off, setOff] = useState<string[]>(['fit'])
  const year = SUBS.filter((s) => off.includes(s.id)).reduce((a, s) => a + s.cents * 12, 0)
  return (
    <div className="subs">
      {SUBS.map((s) => {
        const on = !off.includes(s.id)
        return (
          <button key={s.id} type="button" role="switch" aria-checked={on} onClick={() => setOff(on ? [...off, s.id] : off.filter((x) => x !== s.id))}>
            <span>
              {s.name}
              <small>{s.note}</small>
            </span>
            <b>{euro(s.cents)} €</b>
            <span className="lock-track">
              <i />
            </span>
          </button>
        )
      })}
      <div className="subs-sum">
        <span>Bleibt dir im Jahr</span>
        <Odometer cents={year} run />
      </div>
    </div>
  )
}
