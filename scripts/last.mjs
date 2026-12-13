// Real clicks through principles, roadmap, survey, waitlist and questions. Entries stay in the test browser.
import { chromium } from 'playwright-core'
const URL = process.env.URL || 'http://localhost:5181/'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [w, h, still] of [[1440, 900], [768, 1024], [375, 812], [1440, 900, true]]) {
  const tag = `${w}${still ? 'r' : ''}`
  const c = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: still ? 'reduce' : 'no-preference' })
  const p = await c.newPage()
  const out = []
  p.on('pageerror', (e) => console.log(tag, 'ERR', e.message))
  p.on('console', (m) => m.type() === 'error' && console.log(tag, 'ERR', m.text()))
  p.on('request', (r) => r.method() !== 'GET' && out.push(r.url()))
  await p.goto(URL)
  await p.waitForTimeout(1200)
  await p.evaluate(() => document.documentElement.classList.add('all'))
  const at = async (s, off = 70, ms = 2400) => {
    await p.evaluate(([s, off]) => scrollTo({ top: scrollY + document.querySelector(s).getBoundingClientRect().top - off, behavior: 'instant' }), [s, off])
    await p.waitForTimeout(ms)
  }
  const shot = (n) => p.screenshot({ path: `shots/l${tag}-${n}.png` })
  const say = (...x) => console.log(tag, ...x)

  await at('.prin'); await shot('prin')
  await at('.safe', 60, 900)
  const fp = p.locator('.safe button')
  const r = await fp.boundingBox()
  const open = () => p.evaluate(() => document.querySelector('.safe').classList.contains('is-open'))
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2)
  if (!still) {
    await p.mouse.down(); await p.waitForTimeout(300); await p.mouse.up()
    const short = await open()
    await p.mouse.down(); await p.waitForTimeout(1100); await p.mouse.up()
    say('print short', short, 'long', await open())
  } else { await p.mouse.down(); await p.mouse.up(); say('print tap', await open()) }
  await p.waitForTimeout(700); await shot('open')
  await fp.focus(); await p.keyboard.press('Enter'); say('print enter closes', !(await open()))

  await at('.road', 40, 3600); await shot('road')

  await at('.ask', 40, 1500); await shot('q1')
  const q = () => p.evaluate(() => document.querySelector('.q:not([inert]) h3').textContent)
  await p.getByRole('button', { name: 'Vielleicht' }).click(); await p.waitForTimeout(1300)
  say('q2', await q(), '| focus on it', await p.evaluate(() => document.activeElement === document.querySelector('.q:not([inert]) h3')))
  const g = p.locator('.q-grid button')
  const next = p.locator('.q-foot button')
  say('next locked', await next.isDisabled())
  for (const i of [0, 1, 4]) await g.nth(i).click()
  await g.nth(2).click()
  say('picks', await p.locator('.q-grid [aria-pressed=true]').count(), await p.locator('.q-foot p').textContent())
  await p.waitForTimeout(500); await shot('q2')
  await next.click(); await p.waitForTimeout(1200); await shot('q3')
  say('q3 heading at', await p.evaluate(() => Math.round(document.querySelector('.q:not([inert]) h3').getBoundingClientRect().top)))
  await p.locator('.q-price button').nth(1).click(); await p.waitForTimeout(1400); await shot('q4')
  say('end', await q())
  await p.getByRole('button', { name: 'Zur Warteliste' }).click(); await p.waitForTimeout(2600)
  say('lands at', await p.evaluate(() => Math.round(document.querySelector('#warteliste').getBoundingClientRect().top)))
  await shot('wait')

  const send = p.locator('.tk-row button')
  const bad = () => p.evaluate(() => [...document.querySelectorAll('.tk-bad')].map((e) => e.textContent).filter(Boolean).join(' / '))
  await send.click(); await p.waitForTimeout(600)
  say('empty:', await bad(), '| focus', await p.evaluate(() => document.activeElement.id)); await shot('bad')
  await p.locator('#mail').fill('test@mivo'); await p.keyboard.press('Enter'); await p.waitForTimeout(500)
  say('short:', await bad())
  await p.locator('#mail').fill('Test.Person@example.com'); await p.locator('.tk-ok').click({ position: { x: 15, y: 20 } })
  say('checked', await p.locator('.tk-ok input').isChecked())
  await send.dblclick(); await p.waitForTimeout(1150); await shot('confetti')
  await p.waitForTimeout(2600); await shot('done')
  const list = () => p.evaluate(() => localStorage.getItem('mivo-waitlist-test'))
  say('stored', await list())
  await p.reload(); await p.waitForTimeout(1200)
  await p.locator('#mail').fill('test.person@example.com '); await p.locator('.tk-ok input').check({ force: true }); await send.click(); await p.waitForTimeout(1500)
  say('twice ->', JSON.parse(await list()).length, 'entry,', await p.locator('.tk-done h3').textContent(), '| sent out', out.length)

  await at('.faq', 60, 1600)
  const f = p.locator('.faq button')
  await f.nth(2).click(); await p.waitForTimeout(800); await shot('faq')
  say('faq open', await p.locator('.faq [aria-expanded=true]').count(), 'text', await p.evaluate(() => Math.round(document.querySelector('.faq .is-open p').offsetHeight)))
  say('overflow', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'small', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.prin button,.join button,.faq button')].map((e) => [e.textContent, e.offsetWidth, e.offsetHeight]).filter((v) => v[1] < 44 || v[2] < 44))),
    'clipped', JSON.stringify(await p.evaluate(() => [...document.querySelectorAll('.q,.tk-main,.safe')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className))))
  await c.close()
}
await b.close()
