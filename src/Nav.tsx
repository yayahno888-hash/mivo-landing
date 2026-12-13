import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Mark } from './icons'

const LINKS = [
  ['#karte', 'Karten'],
  ['#cashback', 'Cashback'],
  ['#mivo-ai', 'Mivo AI'],
  ['#pockets', 'Pockets'],
]

export function Nav({ onJump }: { onJump: (hash: string) => void }) {
  const [small, setSmall] = useState(false)
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const f = () => setSmall(scrollY > 40)
    f()
    addEventListener('scroll', f, { passive: true })
    return () => removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      btn.current?.focus()
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [open])
  const jump = (e: MouseEvent, h: string) => {
    e.preventDefault()
    setOpen(false)
    onJump(h)
  }
  const links = LINKS.map(([h, l]) => (
    <a key={h} href={h} onClick={(e) => jump(e, h)}>
      {l}
    </a>
  ))
  return (
    <header className={`nav${small ? ' is-small' : ''}${open ? ' is-open' : ''}`}>
      <div className="nav-glass" aria-hidden="true" />
      <a href="#top" className="brand" aria-label="Mivo, zum Seitenanfang" onClick={(e) => jump(e, '#top')}>
        <Mark /> mivo
      </a>
      <nav aria-label="Hauptnavigation" className="nav-links">
        {links}
      </nav>
      <a href="#warteliste" className="btn btn-line nav-cta" onClick={(e) => jump(e, '#warteliste')}>
        Platz sichern
      </a>
      <button ref={btn} type="button" className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Menü schließen' : 'Menü öffnen'} onClick={() => setOpen(!open)}>
        <i />
        <i />
      </button>
      <nav id="menu" className="sheet" aria-label="Menü" inert={!open}>
        {links}
        <a href="#warteliste" onClick={(e) => jump(e, '#warteliste')}>
          Platz sichern
        </a>
      </nav>
    </header>
  )
}
