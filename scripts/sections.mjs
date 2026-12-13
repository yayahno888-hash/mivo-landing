// Real clicks through the new sections, desktop and phone size.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [w, h] of [[1440, 900], [768, 1024], [375, 812]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 })
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(w, m.type(), m.text().slice(0, 300)))
  p.on('pageerror', (e) => console.log(w, 'PAGEERROR', e.message))
  await p.goto(process.env.URL || 'http://localhost:5180/')
  await p.waitForSelector('.is-ready')
  await p.evaluate(() => document.documentElement.classList.add('all'))
  const at = async (sel, wait = 900) => { await p.evaluate((s) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - 90), sel); await p.waitForTimeout(wait) }
  const shot = (n) => p.screenshot({ path: `shots/s${w}-${n}.png` })
  await p.evaluate(() => scrollTo(0, innerHeight * (innerWidth / innerHeight < 0.9 ? 6.75 : 6.95))); await p.waitForTimeout(2600)
  await p.locator('.lock').click(); await p.waitForTimeout(1300); await shot('lock')
  console.log(w, 'lock:', await p.locator('.lock').getAttribute('aria-checked'))
  await at('.cash-pick', 700)
  await p.locator('.cat').nth(4).click(); await p.waitForTimeout(300); await p.locator('.cat').nth(2).click(); await p.waitForTimeout(500)
  console.log(w, 'picked', await p.locator('.cat[aria-pressed=true]').count(), '|', await p.locator('.cash-count').innerText())
  await shot('cash')
  await p.locator('.cash input').focus(); for (let i = 0; i < 8; i++) await p.keyboard.press('ArrowRight')
  await at('.bon-slot', 2400); await shot('bon')
  console.log(w, 'sum', await p.locator('.bon-sum .sr').innerText(), '| year', await p.locator('.bon-year b').innerText())
  await at('.ai-sec', 600); await at('.ai-talk', 600)
  await p.waitForSelector('.fc', { timeout: 20000 }); await p.waitForTimeout(2200); await shot('ai1')
  for (const [i, sel, n] of [[1, '.act', 'ai2'], [2, '.subs button:nth-child(2)', 'ai3']]) {
    await p.locator('.ai-ask button').nth(i).click(); if (i === 1) { await p.waitForTimeout(500); await at('.ai-talk', 200); await shot('think') }
    await p.waitForSelector(sel, { timeout: 20000 }); await at('.ai-talk', 900); await p.locator(sel).click(); await p.waitForTimeout(1300); await shot(n)
  }
  console.log(w, 'abos', await p.locator('.subs-sum .sr').innerText(), '| overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth))
  console.log(w, 'small targets', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('main button, main a, header a, header button, footer a')].filter((e) => !e.closest('.app') && e.offsetParent).map((e) => [e.className || e.textContent, e.offsetWidth, e.offsetHeight]).filter((x) => x[2] < 44 || x[1] < 44))))
  await p.close()
}
await b.close()
