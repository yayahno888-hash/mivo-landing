// Films the first wheel turns over the hero. EARLY=1 scrolls before the live scene is up.
import { chromium } from 'playwright-core'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const tag = process.env.TAG || 'a'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage({ viewport: { width: 1912, height: 912 } })
await p.goto(process.env.URL || 'http://localhost:5181/')
await p.waitForSelector('.is-ready'); await p.waitForTimeout(2500)
if (process.env.EARLY) { await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(150) }
await p.mouse.move(700, 500)
const c = await p.context().newCDPSession(p)
const f = []
c.on('Page.screencastFrame', (e) => { f.push([e.metadata.timestamp, e.data]); c.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}) })
await c.send('Page.startScreencast', { format: 'jpeg', quality: 85 })
for (let i = 0; i < 14; i++) { await p.mouse.wheel(0, 100); await p.waitForTimeout(70) }
await p.waitForTimeout(900)
await c.send('Page.stopScreencast')
await b.close()
rmSync('shots/scroll', { recursive: true, force: true }); mkdirSync('shots/scroll', { recursive: true })
const n = 12, step = f.length / n
for (let i = 0; i < n; i++) writeFileSync(`shots/scroll/${String(i).padStart(2, '0')}.jpg`, Buffer.from(f[Math.floor(i * step)][1], 'base64'))
console.log(tag, 'frames', f.length)
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', 'shots/scroll/%02d.jpg', '-vf', 'crop=iw*0.44:ih:iw*0.46:0,scale=470:-1,tile=4x3', '-frames:v', '1', `shots/scroll-${tag}.png`])
