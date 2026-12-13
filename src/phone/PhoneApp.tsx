import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, useAnimationControls } from 'motion/react'
import * as m from 'motion/react-m'
import { Icon, Mark, type IconName } from '../icons'
import { Odometer, euro } from './Odometer'

type Screen = 'home' | 'cashback' | 'send' | 'ai'
const ORDER: Screen[] = ['home', 'cashback', 'send', 'ai']
const TABS: { id: Screen; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Start', icon: 'home' },
  { id: 'cashback', label: 'Cashback', icon: 'percent' },
  { id: 'send', label: 'Senden', icon: 'send' },
  { id: 'ai', label: 'Mivo AI', icon: 'spark' },
]

type Tx = { id: number; name: string; note: string; cents: number; icon: IconName }
const START_TX: Tx[] = [
  { id: 1, name: 'Supermarkt', note: 'Heute', cents: -4280, icon: 'cart' },
  { id: 2, name: 'Musikabo', note: 'Gestern', cents: -1099, icon: 'music' },
  { id: 3, name: 'Café', note: 'Gestern', cents: -450, icon: 'cup' },
]

// Rate in percent and an example monthly spend in cents.
const CATS: { id: string; name: string; rate: number; spend: number; icon: IconName }[] = [
  { id: 'markt', name: 'Supermarkt', rate: 3, spend: 24000, icon: 'cart' },
  { id: 'cafe', name: 'Café', rate: 5, spend: 4800, icon: 'cup' },
  { id: 'bahn', name: 'Bahn', rate: 4, spend: 7000, icon: 'train' },
  { id: 'drogerie', name: 'Drogerie', rate: 3, spend: 3600, icon: 'drop' },
  { id: 'kino', name: 'Kino', rate: 6, spend: 2600, icon: 'film' },
  { id: 'tanken', name: 'Tanken', rate: 2, spend: 9000, icon: 'fuel' },
]
const cashbackOf = (ids: string[]) =>
  Math.round(CATS.filter((c) => ids.includes(c.id)).reduce((s, c) => s + (c.spend * c.rate) / 100, 0))

const IN = [0.16, 1, 0.3, 1] as const
const OUT = [0.7, 0, 0.84, 0] as const

export function PhoneApp({ ready, active }: { ready: boolean; active: boolean }) {
  const [screen, setScreen] = useState<Screen>('home')
  const [dir, setDir] = useState(1)
  const [balance, setBalance] = useState(284730)
  const [txs, setTxs] = useState(START_TX)
  const [cats, setCats] = useState(['markt', 'cafe', 'bahn'])
  const [used, setUsed] = useState(false)

  const go = (to: Screen) => {
    setDir(ORDER.indexOf(to) >= ORDER.indexOf(screen) ? 1 : -1)
    setScreen(to)
  }
  const send = (cents: number, to: string) => {
    setBalance((b) => b - cents)
    setTxs((t) => [{ id: Date.now(), name: to, note: 'Gerade eben', cents: -cents, icon: 'send' as const }, ...t].slice(0, 3))
  }

  return (
    <div
      className={`app${used ? ' is-used' : ''}`}
      role="group"
      aria-label="Interaktive Vorschau der Mivo App mit Beispieldaten"
      inert={!active}
      onPointerDown={() => setUsed(true)}
    >
      <div className="app-status" aria-hidden="true">
        <span>9:24</span>
        <span className="app-cam" />
        <span className="app-batt" />
      </div>
      <AnimatePresence initial={false} custom={dir}>
        <m.div
          key={screen}
          className={`app-screen app-${screen}`}
          custom={dir}
          initial="from"
          animate="on"
          exit="to"
          variants={{
            from: (d: number) => ({ x: d * 90, opacity: 0, scale: 0.97 }),
            on: { x: 0, opacity: 1, scale: 1, transition: { duration: 0.46, ease: IN } },
            to: (d: number) => ({ x: d * -50, opacity: 0, scale: 0.97, transition: { duration: 0.2, ease: OUT } }),
          }}
        >
          {screen === 'home' && <Home ready={ready} balance={balance} txs={txs} cashback={cashbackOf(cats)} go={go} />}
          {screen === 'cashback' && <Cashback cats={cats} setCats={setCats} />}
          {screen === 'send' && <Send balance={balance} onSend={send} done={() => go('home')} />}
          {screen === 'ai' && <Ai balance={balance} cats={cats} />}
        </m.div>
      </AnimatePresence>
      <nav className="app-tabs" aria-label="App-Vorschau">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => go(t.id)} aria-current={screen === t.id ? 'page' : undefined}>
            <span className="app-tab-pill" />
            <Icon name={t.icon} size={23} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

type HomeProps = { ready: boolean; balance: number; txs: Tx[]; cashback: number; go: (s: Screen) => void }

function Home({ ready, balance, txs, cashback, go }: HomeProps) {
  return (
    <>
      <div className="home-top">
        <div className="home-brand">
          <Mark size={19} /> mivo
        </div>
        <p>Kontostand</p>
        <Odometer cents={balance} run={ready} from={balance} />
        <div className="home-actions">
          <button type="button" className="home-send" onClick={() => go('send')}>
            <Icon name="send" size={20} /> Senden
          </button>
          <button type="button" onClick={() => go('ai')}>
            <Icon name="spark" size={20} /> Fragen
          </button>
        </div>
      </div>
      <div className="home-sheet">
        <div className="home-tiles">
          <button type="button" className="tile tile-gold" onClick={() => go('cashback')}>
            <span>Cashback</span>
            <strong>+{euro(cashback)} €</strong>
            <small>im Dezember</small>
          </button>
          <div className="tile">
            <svg viewBox="0 0 60 60" className="ring" aria-hidden="true">
              <circle cx="30" cy="30" r="25" />
              <circle cx="30" cy="30" r="25" pathLength="100" className="on" />
            </svg>
            <span>Pocket Urlaub</span>
            <strong>64 %</strong>
          </div>
        </div>
        <ul className="tx">
          {txs.map((t) => (
            <li key={t.id} className={t.id > 9 ? 'is-new' : ''}>
              <span className="tx-ic">
                <Icon name={t.icon} size={21} />
              </span>
              <span>
                {t.name}
                <small>{t.note}</small>
              </span>
              <b>−{euro(-t.cents)} €</b>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

function Cashback({ cats, setCats }: { cats: string[]; setCats: (c: string[]) => void }) {
  const shake = useAnimationControls()
  const toggle = (id: string) => {
    if (cats.includes(id)) setCats(cats.filter((c) => c !== id))
    else if (cats.length < 3) setCats([...cats, id])
    else shake.start({ x: [0, -7, 6, -4, 2, 0], transition: { duration: 0.36 } })
  }
  return (
    <div className="pad">
      <h3>Wofür willst du Geld zurück?</h3>
      <m.p className="cb-hint" animate={shake}>
        <span className={cats.length === 3 ? 'full' : ''}>{cats.length} von 3</span> Kategorien gewählt
      </m.p>
      <div className="cb-grid">
        {CATS.map((c) => (
          <button key={c.id} type="button" aria-pressed={cats.includes(c.id)} onClick={() => toggle(c.id)}>
            <span className="cb-ic">
              <Icon name={c.icon} size={22} />
            </span>
            <span className="cb-swap" aria-hidden="true">
              <Icon name="plus" size={18} />
              <Icon name="check" size={18} />
            </span>
            <strong>{c.rate} %</strong>
            <span>{c.name}</span>
          </button>
        ))}
      </div>
      <div className="cb-sum">
        <span>Beispiel pro Monat</span>
        <Odometer cents={cashbackOf(cats)} run />
      </div>
    </div>
  )
}

const PEOPLE = ['Lena', 'Jonas', 'WG-Kasse']
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'x']

type SendProps = { balance: number; onSend: (c: number, to: string) => void; done: () => void }

function Send({ balance, onSend, done }: SendProps) {
  const [amount, setAmount] = useState('')
  const [to, setTo] = useState(PEOPLE[0])
  const [state, setState] = useState<'edit' | 'busy' | 'ok'>('edit')
  const [error, setError] = useState('')
  const shake = useAnimationControls()
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const cents = Math.round(parseFloat(amount.replace(',', '.') || '0') * 100)

  const press = (k: string) => {
    if (state !== 'edit') return
    setError('')
    setAmount((a) => {
      if (k === 'x') return a.slice(0, -1)
      if (k === ',') return a.includes(',') ? a : (a || '0') + ','
      if (a.includes(',') ? a.split(',')[1].length >= 2 : a.length >= 4) return a
      return a === '0' ? k : a + k
    })
  }
  const submit = () => {
    if (!cents || cents > balance) {
      setError(cents ? 'So viel ist nicht auf dem Konto.' : 'Gib zuerst einen Betrag ein.')
      shake.start({ x: [0, -9, 8, -6, 4, 0], transition: { duration: 0.4 } })
      return
    }
    setState('busy')
    timer.current = window.setTimeout(() => {
      setState('ok')
      onSend(cents, to)
    }, 650)
  }

  if (state === 'ok')
    return (
      <div className="pad sent" role="status">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" pathLength="1" />
          <path d="M38 62 54 78 84 44" pathLength="1" />
        </svg>
        <strong>{euro(cents)} €</strong>
        <p>an {to} gesendet</p>
        <button type="button" className="app-cta" onClick={done}>
          Fertig
        </button>
      </div>
    )

  return (
    <div className="pad send">
      <h3>Geld senden</h3>
      <div className="people" role="group" aria-label="Empfänger">
        {PEOPLE.map((p) => (
          <button key={p} type="button" aria-pressed={to === p} onClick={() => setTo(p)}>
            {p}
          </button>
        ))}
      </div>
      <m.div className={`amount${amount ? '' : ' is-empty'}`} animate={shake} aria-live="polite">
        <AnimatePresence initial={false} mode="popLayout">
          {[...(amount || '0')].map((c, i) => (
            <m.span
              key={`${i}${amount ? c : 'e'}`}
              initial={{ y: 26, opacity: 0, filter: 'blur(5px)' }}
              animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, filter: 'blur(8px)', scale: 0.8, transition: { duration: 0.14 } }}
              transition={{ type: 'spring', stiffness: 170, damping: 22 }}
            >
              {c}
            </m.span>
          ))}
        </AnimatePresence>
        <span className="cur">€</span>
      </m.div>
      <p className={`send-note${error ? ' err' : ''}`} role={error ? 'alert' : undefined}>
        {error || `Verfügbar: ${euro(balance)} €`}
      </p>
      <div className="keys">
        {KEYS.map((k) => (
          <button key={k} type="button" onClick={() => press(k)} aria-label={k === 'x' ? 'Löschen' : k === ',' ? 'Komma' : k}>
            {k === 'x' ? <Icon name="erase" size={25} /> : k}
          </button>
        ))}
      </div>
      <button type="button" className={`app-cta${state === 'busy' ? ' busy' : ''}`} onClick={submit} disabled={state === 'busy'}>
        {state === 'busy' ? 'Wird gesendet…' : 'Senden'}
      </button>
    </div>
  )
}

type Msg = { id: number; me?: boolean; text: string }

function Ai({ balance, cats }: { balance: number; cats: string[] }) {
  const best = CATS.filter((c) => !cats.includes(c.id)).sort((a, b) => b.spend * b.rate - a.spend * a.rate)[0]
  const QA = [
    { q: 'Was bleibt diesen Monat?', a: `Nach 612,00 € für Miete und Abos bleiben dir voraussichtlich ${euro(balance - 61200)} €.` },
    { q: 'Wo kann ich sparen?', a: 'Lieferdienste: 38 € mehr als im November. Mit einem Limit von 80 € holst du das wieder rein.' },
    {
      q: 'Passt mein Cashback?',
      a:
        cats.length < 3
          ? `Du hast noch ${cats.length === 2 ? 'einen Platz' : `${3 - cats.length} Plätze`} frei. ${best.name} würde dir etwa ${euro((best.spend * best.rate) / 100)} € im Monat bringen.`
          : `Mit deiner Auswahl kommst du auf etwa ${euro(cashbackOf(cats))} € im Monat.`,
    },
  ]
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, text: 'Hallo! Ich kenne deine Zahlen. Was möchtest du wissen?' }])
  const [phase, setPhase] = useState<'idle' | 'think' | 'type'>('idle')
  const [typed, setTyped] = useState('')
  const [liked, setLiked] = useState<number[]>([])
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  const ask = (i: number) => {
    if (phase !== 'idle') return
    const { q, a } = QA[i]
    setMsgs((m) => [...m.slice(-1), { id: Date.now(), me: true, text: q }])
    setPhase('think')
    timer.current = window.setTimeout(() => {
      setPhase('type')
      let n = 0
      const tick = () => {
        n++
        setTyped(a.slice(0, n))
        if (n < a.length) {
          const pause = /[.:]/.test(a[n - 1]) && a[n] === ' ' ? 160 : 0
          timer.current = window.setTimeout(tick, 22 + Math.random() * 26 + pause)
        } else {
          setMsgs((m) => [...m, { id: Date.now(), text: a }])
          setTyped('')
          setPhase('idle')
        }
      }
      tick()
    }, 1100)
  }

  return (
    <div className="pad ai">
      <h3>
        <Icon name="spark" size={24} /> Mivo AI
      </h3>
      <div className="ai-log" aria-live="polite" aria-busy={phase !== 'idle'}>
        {msgs.map((x) => (
          <div key={x.id} className={x.me ? 'me' : 'it'}>
            {x.text}
            {!x.me && x.id > 0 && (
              <button
                type="button"
                className="heart"
                aria-pressed={liked.includes(x.id)}
                aria-label="Antwort gefällt mir"
                onClick={() => setLiked((l) => (l.includes(x.id) ? l.filter((y) => y !== x.id) : [...l, x.id]))}
              >
                <Icon name="heart" size={20} />
              </button>
            )}
          </div>
        ))}
        {phase === 'think' && (
          <div className="it think">
            <span>denkt…</span>
          </div>
        )}
        {phase === 'type' && (
          <div className="it" aria-hidden="true">
            {typed}
            <i className="caret" />
          </div>
        )}
      </div>
      <div className="ai-chips">
        {QA.map((x, i) => (
          <button key={x.q} type="button" onClick={() => ask(i)} aria-disabled={phase !== 'idle'}>
            {x.q}
          </button>
        ))}
      </div>
    </div>
  )
}
