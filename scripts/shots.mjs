// node scripts/shots.mjs [WxH@screens ...]  position in screen heights from the top, or #id
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
mkdirSync('shots', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const s of process.argv.slice(2)) {
  const [, w, h, p] = s.match(/(\d+)x(\d+)@(.+)/)
  const pg = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +w < 500 ? 2 : 1 })
  pg.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(s, m.type(), m.text().slice(0, 600)))
  pg.on('pageerror', (e) => console.log(s, 'PAGEERROR', e.message))
  await pg.goto(process.env.URL || 'http://localhost:5180/')
  await pg.waitForSelector('.is-ready')
  await pg.evaluate((k) => scrollTo(0, k[0] === '#' ? document.querySelector(k).getBoundingClientRect().top + scrollY : innerHeight * +k), p)
  await pg.waitForTimeout(+(process.env.WAIT || 3000))
  const over = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (over > 0) console.log(s, 'HORIZONTAL OVERFLOW', over)
  await pg.screenshot({ path: `shots/${w}-${p.replace('#', '')}.png` })
  await pg.close()
}
await b.close()
