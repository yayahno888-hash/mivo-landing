import { useCallback, useEffect, useRef } from 'react'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import type Lenis from 'lenis'
import { Hero } from './Hero'
import { Assistant } from './sections/Assistant'
import { Cashback } from './sections/Cashback'
import { Contracts } from './sections/Contracts'
import { Faq } from './sections/Faq'
import { Join } from './sections/Join'
import { Principles } from './sections/Principles'
import { Roadmap } from './sections/Roadmap'
import { Pockets } from './sections/Pockets'
import { Story } from './sections/Story'
import { Ribbon } from './sections/Ribbon'
import { Nav } from './Nav'
import { Icon } from './icons'
import { useMotionPref } from './motionPref'

export function App() {
  const { animate, reduced, toggle } = useMotionPref()
  const lenis = useRef<Lenis | null>(null)

  useEffect(() => {
    if (!animate || !matchMedia('(hover: hover) and (min-width: 1000px)').matches) return
    let dead = false
    import('lenis').then(({ default: L }) => {
      if (!dead) lenis.current = new L({ lerp: 0.09, autoRaf: true })
    })
    return () => {
      dead = true
      lenis.current?.destroy()
      lenis.current = null
    }
  }, [animate])

  const jump = useCallback(
    (hash: string) => {
      const el = document.querySelector<HTMLElement>(hash === '#karte' ? '.copy-outro' : hash)
      if (!el) return
      document.documentElement.classList.add('all')
      // The card panel lives at the end of the pinned hero.
      const hero = document.querySelector('.hero:not(.is-flat)')
      const y = scrollY + (hash === '#karte' && hero ? hero.getBoundingClientRect().top + innerHeight * 3.15 : el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0))
      if (lenis.current) lenis.current.scrollTo(y, { duration: 1.8 })
      else scrollTo({ top: y, behavior: animate ? 'smooth' : 'auto' })
      if (hash !== '#deck') history.replaceState(null, '', hash)
    },
    [animate],
  )
  useEffect(() => {
    const f = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('main a[href^="#"]')
      if (!a) return
      e.preventDefault()
      jump(a.getAttribute('href')!)
    }
    addEventListener('click', f)
    return () => removeEventListener('click', f)
  }, [jump])

  return (
    <LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion={animate ? 'never' : 'always'}>
      <Nav onJump={jump} />
      <main>
        <Hero animate={animate} lenis={lenis} onJump={jump} />
        <Ribbon animate={animate} />
        <Cashback />
        <Assistant animate={animate} />
        <Pockets animate={animate} />
        <Contracts />
        <Story animate={animate} />
        <Principles animate={animate} />
        <Roadmap />
        <Join animate={animate} onJump={jump} />
        <Faq />
      </main>
      <footer>
        <p>Mivo ist ein Konzept in Entwicklung und noch kein Finanzprodukt. Es werden keine Einlagen angenommen.</p>
        <nav aria-label="Rechtliches">
          <a href="./impressum.html">Impressum</a>
          <a href="./datenschutz.html">Datenschutz</a>
        </nav>
      </footer>
      {reduced && (
        <button type="button" className="motion-pill" onClick={toggle}>
          <Icon name={animate ? 'pause' : 'play'} size={18} />
          {animate ? 'Animationen aus' : 'Animationen ansehen'}
        </button>
      )}
    </MotionConfig>
    </LazyMotion>
  )
}
