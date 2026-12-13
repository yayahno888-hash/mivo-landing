// Real clicks through Pockets, contracts and the story at three widths.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [w, h, rm] of [[1440, 900], [768, 1024], [375, 812], [1440, 900, 'reduce']]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1, reducedMotion: rm ?? 'no-preference' })
  const tag = w + (rm ? 'r' : '')
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(tag, m.type(), m.text().slice(0, 300)))
  p.on('pageerror', (e) => console.log(tag, 'PAGEERROR', e.message))
  await p.goto(process.env.URL || 'http://localhost:5180/')
  await p.waitForSelector('.is-ready')
  await p.evaluate(() => document.documentElement.classList.add('all'))
  const at = async (sel, wait = 900, off = 90) => { await p.evaluate(([s, o]) => scrollTo(0, document.querySelector(s).getBoundingClientRect().top + scrollY - o), [sel, off]); await p.waitForTimeout(wait) }
  const shot = (n) => p.screenshot({ path: `shots/t${tag}-${n}.png` })
  await at(w > 960 ? '.pock' : '.pocket-canvas', 4200, w > 960 ? 0 : 70); await shot('p1')
  const say = async (n) => console.log(tag, n, (await p.locator('.pock-result').innerText()).replace(/\n+/g, ' | '))
  await say('urlaub')
  await p.locator('.goals button').nth(2).click()
  await p.locator('.pock input').focus(); await p.keyboard.press('Home'); await p.waitForTimeout(3800); await say('min'); await shot('p2')
  await p.keyboard.press('End'); await p.waitForTimeout(2500); await say('max'); await shot('p3')
  await at('.con-board', 1500, 100)
  await p.locator('.con-row').nth(4).click(); await p.locator('.con-row').nth(2).click(); await p.waitForTimeout(1300)
  console.log(tag, 'saved', await p.locator('.con-saved .sr').innerText(), '| rest', await p.locator('.con-sum b').innerText()); await shot('con')
  await at('.story-stage', 1600, 90); await shot('s1')
  const cur = () => p.evaluate(() => [...document.querySelectorAll('.st-prog button')].findIndex((e) => e.getAttribute('aria-current') === 'true'))
  const r = await p.locator('.st.is-now').boundingBox()
  await p.mouse.click(r.x + r.width * 0.7, r.y + 200); await p.waitForTimeout(1500); await shot('s2'); const a = await cur()
  await p.mouse.click(r.x + r.width * 0.15, r.y + 200); await p.waitForTimeout(700); const c = await cur()
  if (!rm) { await p.waitForTimeout(6500); console.log(tag, 'tap', a, 'back', c, 'auto', await cur()) } else console.log(tag, 'tap', a, 'back', c)
  for (const i of [2, 3, 4]) { await p.locator('.st-prog button').nth(i).click(); await p.waitForTimeout(1900); await shot('s' + (i + 1)) }
  console.log(tag, 'overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'small', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.pock button,.con button,.story button')].map((e) => [e.className || e.textContent, e.offsetWidth, e.offsetHeight]).filter((x) => x[2] < 44 || x[1] < 44))))
  await p.close()
}
await b.close()
