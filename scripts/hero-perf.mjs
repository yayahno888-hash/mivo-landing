// Real frame times of the 3D stage at three screen sizes and four scroll positions.
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: !process.env.HEAD, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [w, h, d] of [[1912, 912, 1], [1530, 730, 1.25], [1440, 900, 1]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d })
  await p.goto(process.env.URL || 'http://localhost:5181/')
  await p.waitForSelector('.is-ready')
  for (const y of [0, 1.5, 3.2, 5.4]) {
    await p.evaluate((k) => scrollTo(0, innerHeight * k), y)
    await p.waitForTimeout(2500)
    const r = await p.evaluate(() => new Promise((res) => { const o = []; let l = performance.now(); const t = l; const f = (n) => { o.push(n - l); l = n; n - t < 2500 ? requestAnimationFrame(f) : res(o.slice(3).sort((a, b) => a - b)) }; requestAnimationFrame(f) }))
    console.log(`${w}x${h}@${d}`, 'y', y, 'fps', (1000 / (r.reduce((a, b) => a + b) / r.length)).toFixed(0).padStart(4), 'p95', r[(r.length * 0.95) | 0].toFixed(0), 'canvas', await p.evaluate(() => document.querySelector('.stage canvas').width))
  }
  await p.close()
}
await b.close()
