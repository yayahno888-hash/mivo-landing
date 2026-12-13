import type { CSSProperties } from 'react'
import { Title } from '../Title'
import { useInView } from '../useInView'

const STEPS = [
  ['Konzept', 'Hier stehen wir. Du siehst die Idee, die App gibt es noch nicht.'],
  ['Warteliste', 'Du sagst uns, was du brauchst. Danach entscheiden wir, was zuerst gebaut wird.'],
  ['Beta', 'Eine kleine Gruppe von der Liste probiert die App aus und sagt, was nervt.'],
  ['Launch', 'Mivo startet für alle, sobald die App sitzt und die nötigen Genehmigungen da sind.'],
]

// Many loose ideas on the left become one line on the right.
const THREADS = Array.from({ length: 15 }, (_, i) => {
  const s = (i - 7) / 7
  return Array.from({ length: 101 }, (_, k) => {
    const x = k / 100
    const loose = Math.pow(1 - Math.min(1, x / 0.78), 1.7)
    const y = 50 + loose * (s * 45 + 13 * Math.sin(x * 11 + i * 1.9) + 7 * Math.sin(x * 23 - i))
    return [x * 1000, Math.max(1, Math.min(99, y))]
  })
})
const path = (flip: boolean) => (t: number[][], i: number) => <path key={i} d={t.map(([a, b], k) => `${k ? 'L' : 'M'}${flip ? `${b.toFixed(1)} ${a}` : `${a} ${b.toFixed(1)}`}`).join('')} />

export function Roadmap() {
  const [ref, seen] = useInView<HTMLDivElement>()
  return (
    <section className="road" id="plan">
      <Title text="Erst zuhören, dann bauen." />
      <div className={`road-map${seen ? ' is-in' : ''}`} ref={ref}>
        <svg className="road-wide" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
          {THREADS.map(path(false))}
        </svg>
        <svg className="road-tall" viewBox="0 0 100 1000" preserveAspectRatio="none" aria-hidden="true">
          {THREADS.map(path(true))}
        </svg>
        <ol>
          {STEPS.map(([n, t], i) => (
            <li key={n} style={{ '--i': i } as CSSProperties} aria-current={i === 0 ? 'step' : undefined}>
              <i />
              <h3>{n}</h3>
              <p>{t}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
