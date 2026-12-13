import { useState, type CSSProperties } from 'react'
import { Icon, Mark, type IconName } from '../icons'
import { Odometer, euro } from '../phone/Odometer'
import { Title } from '../Title'
import { useInView } from '../useInView'

// Share: how an example budget spreads over the categories.
const CATS: { id: string; name: string; hint: string; rate: number; share: number; icon: IconName }[] = [
  { id: 'markt', name: 'Supermarkt', hint: 'Wocheneinkauf', rate: 3, share: 0.42, icon: 'cart' },
  { id: 'cafe', name: 'Café', hint: 'Flat White', rate: 5, share: 0.09, icon: 'cup' },
  { id: 'bahn', name: 'Bahn', hint: 'Wochenendticket', rate: 4, share: 0.13, icon: 'train' },
  { id: 'drogerie', name: 'Drogerie', hint: 'Shampoo und Co.', rate: 3, share: 0.09, icon: 'drop' },
  { id: 'kino', name: 'Kino', hint: 'Zwei Plätze, Reihe 8', rate: 6, share: 0.06, icon: 'film' },
  { id: 'tanken', name: 'Tanken', hint: 'Einmal voll', rate: 2, share: 0.21, icon: 'fuel' },
]

export function Cashback() {
  const [picked, setPicked] = useState(['markt', 'cafe'])
  const [budget, setBudget] = useState(600)
  const [nudge, setNudge] = useState(0)
  const [ref, seen] = useInView<HTMLDivElement>()
  const lines = picked.map((id) => {
    const c = CATS.find((x) => x.id === id)!
    const spend = Math.round(budget * c.share) * 100
    return { ...c, spend, back: Math.round((spend * c.rate) / 100) }
  })
  const month = lines.reduce((s, l) => s + l.back, 0)

  const toggle = (id: string) => {
    if (picked.includes(id)) setPicked(picked.filter((x) => x !== id))
    else if (picked.length < 3) setPicked([...picked, id])
    else setNudge(nudge + 1)
  }

  return (
    <section className="cash" id="cashback">
      <div className="cash-head">
        <Title text="Geld zurück, wo du es ausgibst." />
        <p>Such dir drei Kategorien aus. Der Bon rechnet mit, und nächsten Monat wählst du neu.</p>
      </div>
      <div className="cash-pick">
        <p key={nudge} className={`cash-count${nudge ? ' shake' : ''}`} role="status">
          {picked.length === 3 ? 'Drei gewählt. Zum Tauschen eine abwählen.' : `${picked.length} von 3 gewählt`}
        </p>
        <div className="cash-grid">
          {CATS.map((c) => (
            <button
              key={c.id}
              type="button"
              className="cat"
              aria-pressed={picked.includes(c.id)}
              onClick={() => toggle(c.id)}
              onPointerMove={(e) => {
                if (e.pointerType !== 'mouse') return
                const r = e.currentTarget.getBoundingClientRect()
                e.currentTarget.style.setProperty('--rx', `${(0.5 - (e.clientY - r.top) / r.height) * 14}deg`)
                e.currentTarget.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`)
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.setProperty('--rx', '0deg')
                e.currentTarget.style.setProperty('--ry', '0deg')
              }}
            >
              <span className="cat-in">
                <Icon name={c.icon} size={30} />
                <strong>{c.rate} %</strong>
                <span>{c.name}</span>
              </span>
            </button>
          ))}
        </div>
        <label className="range">
          <span>
            Ausgaben im Monat <output>{budget.toLocaleString('de-DE')} €</output>
          </span>
          <input type="range" min={200} max={2000} step={50} value={budget} onChange={(e) => setBudget(+e.target.value)} style={{ '--v': (budget - 200) / 1800 } as CSSProperties} />
        </label>
      </div>
      <div className={`bon-slot${seen ? ' is-in' : ''}`} ref={ref}>
        <div className="bon">
          <div className="bon-head">
            <Mark size={22} /> mivo
          </div>
          <p className="bon-sub">Dein Cashback im Monat</p>
          <ul>
            {CATS.map((c) => {
              const l = lines.find((x) => x.id === c.id)
              return (
                <li key={c.id} className={l ? 'on' : ''} aria-hidden={!l}>
                  <div>
                    <span>
                      {c.name}
                      <small>{c.hint}</small>
                    </span>
                    <span>
                      {l ? `+${euro(l.back)} €` : ''}
                      <small>{l ? `${c.rate} % von ${l.spend / 100} €` : ''}</small>
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
          {!picked.length && <p className="bon-empty">Noch leer. Tipp links auf eine Kategorie.</p>}
          <div className="bon-sum">
            <span>Im Monat</span>
            <Odometer cents={month} run={seen} />
          </div>
          <div className="bon-year">
            <span>Im Jahr</span>
            <b>{euro(month * 12)} €</b>
          </div>
          <p className="bon-note">Beispielrechnung. Sätze und Kategorien sind Teil des Konzepts.</p>
        </div>
      </div>
    </section>
  )
}
