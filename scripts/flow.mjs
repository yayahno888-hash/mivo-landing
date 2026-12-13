// Walks through the phone with real mouse clicks and records a video.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
rmSync('shots/video', { recursive: true, force: true })
mkdirSync('shots/video', { recursive: true })
const url = process.env.URL || 'http://localhost:5180/'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const size = { width: 1440, height: 900 }
const c = await b.newContext({ viewport: size })
const p = await c.newPage()
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 300)))
p.on('pageerror', (e) => console.log('PAGEERROR', e.message))
const cdp = await c.newCDPSession(p)
const list = []
cdp.on('Page.screencastFrame', (f) => {
  const name = `${String(list.length).padStart(5, '0')}.jpg`
  writeFileSync(`shots/video/${name}`, Buffer.from(f.data, 'base64'))
  list.push([name, f.metadata.timestamp])
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
})
if (process.env.VIDEO) await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92 })
await p.goto(url)
await p.waitForSelector('.is-ready')
console.log('gpu', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(e.UNMASKED_RENDERER_WEBGL) }))
await p.waitForTimeout(2600)
// Coordinates only: proves the hit area matches what is drawn.
const tap = async (sel, wait = 500) => {
  const r = await p.locator(sel).first().boundingBox()
  await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 14 })
  await p.waitForTimeout(250)
  const q = await p.locator(sel).first().boundingBox()
  await p.mouse.click(q.x + q.width / 2, q.y + q.height / 2)
  await p.waitForTimeout(wait)
}
const shot = (n) => p.screenshot({ path: `shots/flow-${n}.png` })
await tap('.home-send', 900)
await tap('.send .app-cta', 250)
console.log('empty ->', await p.locator('.send-note').innerText())
await tap('.keys button:nth-child(2)', 200)
await tap('.keys button:nth-child(11)', 500)
await shot('send')
await tap('.send .app-cta', 2000)
await shot('sent')
console.log('sent ->', (await p.locator('.sent').innerText()).replace(/\n+/g, ' | '))
await tap('.sent .app-cta', 1800)
await shot('home')
console.log('balance ->', await p.locator('.home-top .sr').innerText(), '| first tx:', (await p.locator('.tx li').first().innerText()).replace(/\n+/g, ' '))
await tap('.app-tabs button:nth-child(2)', 900)
await tap('.cb-grid button:nth-child(2)', 400)
await tap('.cb-grid button:nth-child(5)', 1100)
await shot('cashback')
console.log('cashback ->', await p.locator('.cb-sum .sr').innerText())
await tap('.app-tabs button:nth-child(4)', 900)
await tap('.ai-chips button:nth-child(1)', 600)
await shot('think')
await p.waitForSelector('.heart', { timeout: 15000 })
await tap('.heart', 900)
await shot('ai')
console.log('ai ->', await p.locator('.ai-log .it').last().innerText())
await p.mouse.move(720, 800, { steps: 20 })
const fps = p.evaluate(() => new Promise((r) => { const d = []; let l = performance.now(); const f = (n) => { d.push(n - l); l = n; d.length < 300 ? requestAnimationFrame(f) : r(d.slice(5).sort((a, b) => a - b)) }; requestAnimationFrame(f) }))
for (let i = 0; i < 95; i++) { await p.mouse.wheel(0, 30); await p.waitForTimeout(45) }
const d = await fps
console.log('frame ms median', d[d.length >> 1].toFixed(1), 'p95', d[Math.floor(d.length * 0.95)].toFixed(1))
await p.waitForTimeout(1800)
await tap('.finishes button:nth-child(2)', 2200)
await shot('gold')
await tap('.finishes button:nth-child(3)', 2400)
await shot('graphit')
await c.close()
if (list.length) {
  writeFileSync('shots/video/list.txt', list.map(([n, t], i) => `file '${n}'\nduration ${Math.max(0.001, (list[i + 1]?.[1] ?? t + 0.05) - t).toFixed(4)}`).join('\n'))
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', 'list.txt', '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '../hero.mp4'], { cwd: 'shots/video' })
  console.log('video frames', list.length)
}

// Reduced motion
const r = await b.newContext({ viewport: size, reducedMotion: 'reduce' })
const q = await r.newPage()
await q.goto(url); await q.waitForSelector('.is-ready'); await q.waitForTimeout(700)
await q.screenshot({ path: 'shots/reduced.png' })
console.log('reduced:', await q.evaluate(() => document.documentElement.dataset.motion), await q.locator('.motion-pill').innerText())
await q.click('.motion-pill')
console.log('after pill:', await q.evaluate(() => document.documentElement.dataset.motion))
await r.close()
await b.close()

// No WebGL
const n = await chromium.launch({ channel: 'chrome', args: ['--disable-gpu', '--disable-3d-apis'] })
const w = await n.newPage({ viewport: size })
await w.goto(url); await w.waitForSelector('.is-ready'); await w.waitForTimeout(900)
console.log('flat:', await w.locator('.hero.is-flat').count())
await w.screenshot({ path: 'shots/flat.png' })
await w.locator('.home-send').click({ timeout: 3000 })
await w.waitForTimeout(600)
console.log('flat click ok:', await w.locator('.keys').count())
await n.close()
