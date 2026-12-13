import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Icon, Mark, type IconName } from '../icons'
import { Title } from '../Title'
import { join, mode, validEmail, type Answers, type Mode } from '../waitlist'

const SALARY = [
  ['yes', 'Ja, sofort'],
  ['maybe', 'Vielleicht'],
  ['second', 'Nein, nur als Zweitkonto'],
]
const FEATURES: [string, string, IconName][] = [
  ['cashback', 'Cashback nach Wahl', 'percent'],
  ['ai', 'Mivo AI', 'spark'],
  ['pockets', 'Pockets', 'pocket'],
  ['contracts', 'Verträge im Blick', 'doc'],
  ['invest', 'Investieren', 'chart'],
  ['cards', 'Karten aus Metall', 'card'],
]
const PRICES = [0, 3, 5, 9]
const LAST = 3

export function Join({ animate, onJump }: { animate: boolean; onJump: (hash: string) => void }) {
  const [a, setA] = useState<Answers>({ salary: null, features: [], premium: null })
  return (
    <div className="join">
      <Survey a={a} setA={setA} onJump={onJump} />
      <Waitlist answers={a} animate={animate} />
    </div>
  )
}

function Survey({ a, setA, onJump }: { a: Answers; setA: (a: Answers) => void; onJump: (hash: string) => void }) {
  const [at, setAt] = useState(0)
  const [full, setFull] = useState(0)
  const heads = useRef<(HTMLHeadingElement | null)[]>([])
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  // The old buttons are gone for the keyboard, so the next question takes the focus.
  const first = useRef(true)
  const deck = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (first.current) first.current = false
    else {
      heads.current[at]?.focus({ preventScroll: true })
      // On a phone the button sits far below the next heading.
      const top = deck.current!.getBoundingClientRect().top
      if (top < 90) onJump('#deck')
    }
  }, [at])
  const go = (n: number) => {
    clearTimeout(timer.current)
    setAt(n)
  }
  /** Lets the chosen button light up before the card leaves. */
  const then = (n: number) => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => go(n), 380)
  }
  const toggle = (id: string) => {
    if (a.features.includes(id)) setA({ ...a, features: a.features.filter((x) => x !== id) })
    else if (a.features.length < 3) setA({ ...a, features: [...a.features, id] })
    else setFull(full + 1)
  }
  const missing = 3 - a.features.length
  const card = (i: number, title: string, body: ReactNode) => (
    <div key={i} className={`q${i < at ? ' is-gone' : ''}`} inert={i !== at} style={{ '--d': Math.max(0, i - at), zIndex: 9 - i } as CSSProperties}>
      <h3 ref={(el) => void (heads.current[i] = el)} tabIndex={-1}>
        {title}
      </h3>
      {body}
    </div>
  )

  return (
    <section className="ask" id="mitbauen">
      <div className="ask-head">
        <Title text="Bau Mivo mit." />
        <p>Drei Fragen, keine Minute. Deine Antworten zeigen uns, was zuerst dran ist.</p>
        <div className="ask-nav">
          <button type="button" className="st-btn" aria-label="Vorige Frage" disabled={!at} onClick={() => go(at - 1)}>
            <Icon name="send" style={{ transform: 'scaleX(-1)' }} />
          </button>
          <span role="status">{at < LAST ? `Frage ${at + 1} von 3` : 'Alle Fragen beantwortet'}</span>
        </div>
      </div>
      <div className="deck" id="deck" ref={deck}>
        {card(
          0,
          'Würdest du dein Gehalt auf Mivo eingehen lassen?',
          <div className="q-list">
            {SALARY.map(([id, t]) => (
              <button
                key={id}
                type="button"
                aria-pressed={a.salary === id}
                onClick={() => {
                  setA({ ...a, salary: id })
                  then(1)
                }}
              >
                {t}
                <i>
                  <Icon name="check" size={20} strokeWidth={2.6} />
                </i>
              </button>
            ))}
          </div>,
        )}
        {card(
          1,
          'Welche drei Dinge brauchst du zuerst?',
          <>
            <div className="q-grid">
              {FEATURES.map(([id, t, icon]) => (
                <button key={id} type="button" aria-pressed={a.features.includes(id)} onClick={() => toggle(id)}>
                  <Icon name={icon} size={26} />
                  {t}
                </button>
              ))}
            </div>
            <div className="q-foot">
              <p key={full} className={full ? 'shake' : ''} role="status">
                {a.features.length} von 3 gewählt
              </p>
              <button type="button" className="btn q-next" disabled={missing > 0} onClick={() => go(2)}>
                Weiter
              </button>
            </div>
          </>,
        )}
        {card(
          2,
          'Was dürfte Mivo Premium im Monat kosten?',
          <div className="q-price">
            {PRICES.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={a.premium === p}
                onClick={() => {
                  setA({ ...a, premium: p })
                  then(3)
                }}
              >
                <b>{p} €</b>
                {p === 0 && <small>Ich nehme die Gratisversion.</small>}
              </button>
            ))}
          </div>,
        )}
        {card(
          3,
          'Danke, das hilft.',
          <div className="q-end">
            <dl>
              <div>
                <dt>Gehalt</dt>
                <dd>{SALARY.find(([id]) => id === a.salary)?.[1]}</dd>
              </div>
              <div>
                <dt>Zuerst</dt>
                <dd>{FEATURES.filter(([id]) => a.features.includes(id)).map(([, t]) => t).join(', ')}</dd>
              </div>
              <div>
                <dt>Premium</dt>
                <dd>{a.premium} € im Monat</dd>
              </div>
            </dl>
            <p>
              Noch liegen deine Antworten nur hier auf deinem Gerät. Wir bekommen sie erst, wenn du dich auf die Warteliste setzt.
            </p>
            <button type="button" className="btn q-next" onClick={() => onJump('#warteliste')}>
              Zur Warteliste
            </button>
          </div>,
        )}
      </div>
    </section>
  )
}

type Phase = 'idle' | 'busy' | 'done'

function Waitlist({ answers, animate }: { answers: Answers; animate: boolean }) {
  const [email, setEmail] = useState('')
  const [ok, setOk] = useState(false)
  const [bad, setBad] = useState<{ email?: string; ok?: string; send?: string }>({})
  const [phase, setPhase] = useState<Phase>('idle')
  const [where, setWhere] = useState<Mode | null>(null)
  const ticket = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLInputElement>(null)
  const done = useRef<HTMLHeadingElement>(null)
  useEffect(() => setWhere(mode()), [])
  useEffect(() => {
    if (phase !== 'done') return
    done.current?.focus({ preventScroll: true })
    if (animate) confetti(ticket.current!)
  }, [phase])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (phase !== 'idle') return
    const next: typeof bad = {}
    if (!email.trim()) next.email = 'Trag deine E-Mail-Adresse ein.'
    else if (!validEmail(email.trim())) next.email = 'Diese Adresse ist unvollständig. Beispiel: name@post.de'
    if (!ok) next.ok = 'Ohne dein Einverständnis dürfen wir dir nicht schreiben.'
    setBad(next)
    if (next.email || next.ok) {
      ;(next.email ? field : box).current?.focus()
      if (!animate) return
      const frames = [0, -9, 7, -5, 2, 0].map((x) => ({ transform: `translateX(${x}px)` }))
      for (const el of [next.email && field.current, next.ok && box.current]) if (el) el.parentElement!.animate(frames, 420)
      return
    }
    setPhase('busy')
    try {
      await join(email, answers)
      setPhase('done')
    } catch (err) {
      setPhase('idle')
      setBad({
        send:
          (err as Error).message === 'closed'
            ? 'Die Warteliste ist noch nicht geöffnet. Es wurde nichts gespeichert.'
            : 'Das hat nicht geklappt. Prüf deine Verbindung und versuch es noch einmal.',
      })
    }
  }
  const answered = answers.salary || answers.features.length > 0 || answers.premium !== null

  return (
    <section className="wait" id="warteliste">
      <Title text="Hol dir deinen Platz." />
      <div className={`ticket${phase === 'done' ? ' is-done' : ''}`} ref={ticket}>
        <div className="tk-main">
          {phase === 'done' ? (
            <div className="tk-done">
              <h3 ref={done} tabIndex={-1}>
                Dein Platz ist gesichert.
              </h3>
              <p>Wir schreiben dir, sobald es Neues zu Mivo gibt. Bis dahin hörst du nichts von uns.</p>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <label htmlFor="mail">E-Mail-Adresse</label>
              <div className="tk-row">
                <input
                  ref={field}
                  id="mail"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="name@post.de"
                  value={email}
                  aria-invalid={!!bad.email}
                  aria-describedby="mail-bad"
                  onChange={(e) => {
                    setEmail(e.target.value)
                    setBad({ ...bad, email: undefined })
                  }}
                />
                <button type="submit" className="btn" aria-disabled={phase === 'busy'}>
                  {phase === 'busy' ? <span className="tk-busy">Wird gesichert…</span> : 'Platz sichern'}
                </button>
              </div>
              <p className="tk-bad" id="mail-bad" role="alert">
                {bad.email}
              </p>
              <label className="tk-ok">
                <input
                  ref={box}
                  type="checkbox"
                  checked={ok}
                  aria-invalid={!!bad.ok}
                  aria-describedby="ok-bad"
                  onChange={(e) => {
                    setOk(e.target.checked)
                    setBad({ ...bad, ok: undefined })
                  }}
                />
                <i aria-hidden="true">
                  <Icon name="check" size={20} strokeWidth={2.8} />
                </i>
                <span>Ich bin einverstanden, per <span className="nb">E-Mail</span> über Mivo informiert zu werden. Abmeldung jederzeit möglich.</span>
              </label>
              <p className="tk-bad" id="ok-bad" role="alert">
                {bad.ok}
              </p>
              <p className="tk-bad" role="alert">
                {bad.send}
              </p>
              <p className="tk-small">
                {answered && 'Deine Antworten aus der Umfrage speichern wir mit. '}
                Mehr dazu im <a href="./datenschutz.html">Datenschutz</a>.
              </p>
            </form>
          )}
        </div>
        <div className="tk-stub" aria-hidden="true">
          <Mark size={46} />
          <span className="tk-check">
            <svg viewBox="0 0 60 60">
              <circle cx="30" cy="30" r="27" pathLength="1" />
              <path d="M18 31l8.5 8.5L43 22" pathLength="1" />
            </svg>
          </span>
          <b>{phase === 'done' ? 'Gesichert' : 'Warteliste'}</b>
        </div>
      </div>
      {where === 'test' && <p className="wait-test">Testmodus: Einträge bleiben in diesem Browser und werden nicht verschickt.</p>}
      {where === 'closed' && <p className="wait-test">Die Warteliste ist noch nicht geöffnet.</p>}
    </section>
  )
}

/** One burst of paper and gold from the stub. */
function confetti(host: HTMLElement) {
  const colors = ['#f1dfbb', '#e6cc9c', '#a04f65', '#f3cdd5', '#f3eee6']
  const r = host.querySelector('.tk-stub')!.getBoundingClientRect()
  const h = host.getBoundingClientRect()
  for (let i = 0; i < 46; i++) {
    const e = document.createElement('i')
    e.className = 'bit'
    e.style.cssText = `left:${r.left - h.left + r.width / 2}px;top:${r.top - h.top + r.height / 2}px;background:${colors[i % 5]};${i % 3 ? '' : 'border-radius:50%;width:10px;height:10px'}`
    host.append(e)
    const w = -Math.PI / 2 + (Math.random() - 0.5) * 2.5
    const f = 140 + Math.random() * 260
    const x = Math.cos(w) * f
    const y = Math.sin(w) * f
    const turn = (Math.random() - 0.5) * 1100
    e.animate(
      [
        { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 1, easing: 'cubic-bezier(.16,1,.3,1)' },
        { transform: `translate(${x}px,${y}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.42, easing: 'cubic-bezier(.45,0,.75,.6)' },
        { transform: `translate(${x * 1.25}px,${y + 420}px) rotate(${turn}deg)`, opacity: 0 },
      ],
      { duration: 1900 + Math.random() * 700, fill: 'both' },
    ).onfinish = () => e.remove()
  }
}
