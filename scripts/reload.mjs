// What a visitor sees and feels in the first seconds after a reload. Cached files, real speed.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
const b = await chromium.launch({ channel: 'chrome', headless: !process.env.HEAD, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const open = async () => {
  const c = await b.newContext({ viewport: { width: 1912, height: 912 } })
  const p = await c.newPage()
  await p.addInitScript(() => {
    const L = (window.__l = { long: [], gaps: [], marks: {} })
    new PerformanceObserver((l) => l.getEntries().forEach((e) => L.long.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true })
    let last = performance.now()
    const f = (t) => { if (t - last > 34) L.gaps.push([Math.round(last), Math.round(t - last)]); last = t
      const h = document.querySelector('.hero'); if (h && !L.marks.html) L.marks.html = Math.round(t); if (h?.classList.contains('is-ready') && !L.marks.ready) L.marks.ready = Math.round(t); requestAnimationFrame(f) }
    requestAnimationFrame(f)
  })
  return [c, p]
}
const url = process.env.URL || 'http://localhost:5181/'
const read = (p) => p.evaluate(() => ({ ...window.__l, fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime) }))
const say = (n, r) => console.log(n, 'fcp', r.fcp, JSON.stringify(r.marks), '| frozen total', r.gaps.reduce((a, g) => a + g[1], 0), '| gaps [at,ms]', JSON.stringify(r.gaps))
for (let i = 0; i < 3; i++) {
  const [c, p] = await open()
  await p.goto(url, { waitUntil: 'commit' }); await p.waitForTimeout(5000); say('first visit', await read(p)); await c.close()
}
const [c, p] = await open()
await p.goto(url); await p.waitForSelector('.is-ready'); await p.waitForTimeout(1500)
for (let i = 0; i < 4; i++) {
  await p.reload({ waitUntil: 'commit' })
  if (process.env.MOVE) for (let k = 0; k < 10; k++) { await p.mouse.move(400 + k * 20, 400); await p.waitForTimeout(40) }
  await p.waitForTimeout(4500)
  say('reload', await read(p))
}
if (process.env.FILM) {
  mkdirSync('shots/film', { recursive: true })
  const cdp = await c.newCDPSession(p); let n = 0; let t0 = 0; const frames = []
  cdp.on('Page.screencastFrame', (e) => { t0 ||= e.metadata.timestamp; frames.push([e.metadata.timestamp - t0, e.data]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}) })
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 640 })
  if (process.env.FILM === 'first') await p.evaluate(() => sessionStorage.clear())
  await p.reload({ waitUntil: 'commit' }); await p.waitForTimeout(4500); await cdp.send('Page.stopScreencast')
  const { writeFileSync } = await import('node:fs'); let want = 0
  for (const [t, d] of frames) if (t >= want && n < 16) { writeFileSync(`shots/film/${String(n++).padStart(2, '0')}.jpg`, Buffer.from(d, 'base64')); want = t + 0.14; process.stdout.write(t.toFixed(2) + ' ') }
}
await b.close()
