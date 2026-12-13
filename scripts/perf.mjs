// Cost of one frame per section: frame rate unlocked, so faster is visible beyond the screen's refresh rate.
// JS = main thread work per frame, frame = whole frame including the graphics chip.
import { chromium } from 'playwright-core'
const b = await chromium.launch({
  channel: 'chrome',
  headless: !process.env.HEAD,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.env.VSYNC ? [] : ['--disable-frame-rate-limit', '--disable-gpu-vsync'])],
})
const p = await b.newPage({ viewport: { width: 1912, height: 912 }, deviceScaleFactor: +(process.env.DPR || 1) })
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
const cdp = await p.context().newCDPSession(p)
await cdp.send('Performance.enable')
await p.goto(process.env.URL || 'http://localhost:5181/')
await p.waitForSelector('.is-ready')
if (process.env.CSS) await p.addStyleTag({ content: process.env.CSS })
await p.waitForTimeout(2500)
const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
const measure = async (name, scroll) => {
  const a = await metric()
  const d = await p.evaluate(
    (s) =>
      new Promise((res) => {
        const out = []
        const y0 = scrollY
        const t0 = performance.now()
        let l = t0
        const f = (n) => {
          out.push(n - l)
          l = n
          if (s) scrollTo(0, y0 + Math.sin((n - t0) / 400) * 160)
          if (n - t0 < 2500) requestAnimationFrame(f)
          else res(out.slice(3).sort((x, y) => x - y))
        }
        requestAnimationFrame(f)
      }),
    scroll,
  )
  const z = await metric()
  const n = d.length
  if (!n) return console.log(name, "no frames")
  console.log(name.padEnd(22), 'frame', (d.reduce((x, y) => x + y, 0) / n).toFixed(1).padStart(5), 'p95', d[(n * 0.95) | 0].toFixed(1).padStart(5), 'max', d[n - 1].toFixed(0).padStart(4), '>20ms', String(d.filter((x) => x > 20).length).padStart(2), 'JS', (((z.TaskDuration - a.TaskDuration) * 1000) / n).toFixed(2).padStart(5))
}
for (const [name, y] of [['hero', 0], ['cards', 3.2], ['single card', 5.4]]) {
  await p.evaluate((k) => scrollTo(0, innerHeight * k), y)
  await p.waitForTimeout(1500)
  await measure(name)
}
for (const s of ['.ribbon', '.cash', '.ai-sec', '.pock', '.con', '.story-stage', '.prin', '.road', '.ask', '.wait', '.faq']) {
  if (!(await p.$(s))) continue
  await p.evaluate(() => document.documentElement.classList.add('all'))
  await p.evaluate((k) => scrollTo(0, document.querySelector(k).getBoundingClientRect().top + scrollY - 60), s)
  await p.waitForTimeout(s === '.ai-sec' ? 9000 : 3500)
  await measure(s)
  await measure(s + ' scroll', true)
}
if (await p.$('.ai-sec')) {
  await p.evaluate(() => scrollTo(0, document.querySelector('.ai-sec').getBoundingClientRect().top + scrollY - 60))
  await p.waitForTimeout(500)
  await p.locator('.ai-ask button').nth(1).click()
  await measure('.ai-sec thinking')
}
await b.close()
