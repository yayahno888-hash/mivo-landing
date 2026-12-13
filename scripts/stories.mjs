// Opens the story circles with real clicks and swipes at four widths, then once without motion.
import { chromium } from 'playwright-core'
const URL = process.env.URL || 'http://localhost:5181/'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [w, h, still] of [[1912, 912], [1440, 900], [768, 1024], [375, 812], [375, 667], [1440, 900, true]]) {
  const tag = `${w}x${h}${still ? 'r' : ''}`
  const p = await b.newPage({ viewport: { width: w, height: h }, reducedMotion: still ? 'reduce' : 'no-preference' })
  p.on('pageerror', (e) => console.log(tag, 'ERR', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log(tag, 'ERR', m.text()))
  await p.goto(URL)
  await p.waitForSelector('.is-ready')
  await p.waitForTimeout(2500)
  const shot = (n) => p.screenshot({ path: `shots/st-${tag}-${n}.png` })
  const title = () => p.evaluate(() => document.querySelector('.slide.is-now h2')?.textContent ?? 'closed')
  await shot('top')
  console.log(tag, 'layout', JSON.stringify(await p.evaluate(() => {
    const r = (s) => { const x = document.querySelector(s).getBoundingClientRect(); return [x.top, x.bottom].map(Math.round) }
    return { nav: r('.nav'), rail: r('.rail'), h1: r('h1'), cta: r('.cta-row'), overflow: document.documentElement.scrollWidth - innerWidth }
  })))
  await p.locator('.rail button').nth(0).click()
  await p.waitForTimeout(250)
  if (w === 1440 && !still) await shot('opening')
  await p.waitForTimeout(1900)
  await shot('a1')
  const box = await p.locator('.sv-box').boundingBox()
  const x = (k) => box.x + box.width * k
  const y = box.y + box.height * 0.45
  const t0 = await title()
  await p.mouse.click(x(0.8), y); await p.waitForTimeout(1800)
  const t1 = await title(); await shot('a2')
  await p.mouse.click(x(0.1), y); await p.waitForTimeout(400)
  console.log(tag, 'tap', t1 !== t0, 'back', (await title()) === t0)
  if (!still) {
    await p.mouse.move(x(0.5), y); await p.mouse.down(); await p.waitForTimeout(7000)
    const held = await title(); await p.mouse.up(); await p.waitForTimeout(300)
    console.log(tag, 'hold pauses', held === t0 && (await title()) === t0)
    await p.waitForTimeout(6000)
    console.log(tag, 'auto', (await title()) !== t0)
  }
  // Swipe left: next story.
  for (let i = 1; i < 6; i++) {
    await p.mouse.move(x(0.8), y); await p.mouse.down(); await p.mouse.move(x(0.3), y + 5, { steps: 4 }); await p.mouse.up()
    if (i === 1 && w === 1440 && !still) { await p.waitForTimeout(130); await shot('cube') }
    await p.waitForTimeout(2600)
    await shot('s' + i)
    console.log(tag, i, await title(), '| cut off', await p.evaluate(() => { const s = document.querySelector('.slide.is-now'); const art = s.querySelector('.st-art'), t = s.querySelector('h2').getBoundingClientRect().top; const low = Math.max(...[...art.querySelectorAll('p,span,.sa-card,.sa-pile i')].map((e) => e.getBoundingClientRect().bottom), 0); return [s.scrollHeight - s.clientHeight, low > t ? 'OVERLAP ' + Math.round(low - t) : 'ok'].join(' ') }))
  }
  await p.keyboard.press('Escape'); await p.waitForTimeout(700)
  console.log(tag, 'esc', await title(), '| focus', await p.evaluate(() => document.activeElement.textContent), '| seen', await p.locator('.rail .is-seen').count())
  await p.locator('.rail button').nth(2).click(); await p.waitForTimeout(900)
  await p.mouse.move(x(0.5), y - 100); await p.mouse.down(); await p.mouse.move(x(0.5), y + 120, { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(700)
  console.log(tag, 'swipe down', await title())
  await p.locator('.rail button').nth(2).click(); await p.waitForTimeout(900)
  console.log(tag, 'small', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.rail button,.sv button')].filter((e) => e.offsetParent && !e.closest('[inert]')).map((e) => [e.textContent || e.ariaLabel, e.offsetWidth, e.offsetHeight]).filter((v) => v[1] < 44 || v[2] < 44))))
  await p.locator('.slide.is-now .sv-link').click(); await p.waitForTimeout(3000)
  console.log(tag, 'link lands at', await p.evaluate(() => Math.round(document.querySelector('#cashback').getBoundingClientRect().top)), '| scroll free', await p.evaluate(() => !document.documentElement.classList.contains('no-scroll')))
  await p.close()
}
await b.close()
