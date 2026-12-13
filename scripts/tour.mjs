// Records a scroll through the whole page into shots/tour.mp4.
import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
rmSync('shots/tour', { recursive: true, force: true })
mkdirSync('shots/tour', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const c = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p = await c.newPage()
const cdp = await c.newCDPSession(p)
const list = []
cdp.on('Page.screencastFrame', (f) => {
  const name = `${String(list.length).padStart(5, '0')}.jpg`
  writeFileSync(`shots/tour/${name}`, Buffer.from(f.data, 'base64'))
  list.push([name, f.metadata.timestamp])
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {})
})
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90 })
await p.goto(process.env.URL || 'http://localhost:5181/')
await p.waitForSelector('.is-ready')
await p.waitForTimeout(2200)
await p.mouse.move(700, 450)
const to = async (target) => {
  for (let i = 0; i < 900; i++) {
    const left = (await p.evaluate((t) => (typeof t === 'number' ? t * innerHeight : scrollY + document.querySelector(t).getBoundingClientRect().top - 80), target)) - (await p.evaluate(() => scrollY))
    if (left < 60) return
    await p.mouse.wheel(0, Math.min(46, left))
    await p.waitForTimeout(16)
  }
}
const part = process.env.PART
if (part !== '2') {
await to(3.2); await p.waitForTimeout(1300)
await to(6.95); await p.waitForTimeout(900)
await p.click('.lock'); await p.waitForTimeout(1500); await p.click('.lock'); await p.waitForTimeout(1100)
await to('.cash'); await p.waitForTimeout(1900)
await p.locator('.cat').nth(4).click(); await p.waitForTimeout(1300)
await p.locator('.cat').nth(5).click(); await p.waitForTimeout(700)
await to('.cash-pick')
const r = await p.locator('input[type=range]').boundingBox()
await p.mouse.move(r.x + r.width * 0.23, r.y + 24); await p.mouse.down(); await p.mouse.move(r.x + r.width * 0.75, r.y + 24, { steps: 45 }); await p.mouse.up(); await p.waitForTimeout(1300)
await to('.ai-sec'); await p.waitForSelector('.fc', { timeout: 20000 }); await p.waitForTimeout(2400)
await p.locator('.ai-ask button').nth(2).click(); await p.waitForSelector('.subs', { timeout: 20000 }); await p.waitForTimeout(900)
await p.locator('.subs button').nth(1).click(); await p.waitForTimeout(1700)
} else {
  await p.evaluate(() => scrollTo(0, document.querySelector('.pock').getBoundingClientRect().top + scrollY - 420)); await p.waitForTimeout(500)
  await to('.pock'); await p.waitForTimeout(2600)
  const r = await p.locator('.pock input').boundingBox()
  await p.mouse.move(r.x + r.width * 0.19, r.y + 24, { steps: 20 }); await p.mouse.down(); await p.mouse.move(r.x + 12, r.y + 24, { steps: 50 }); await p.waitForTimeout(1500)
  await p.mouse.move(r.x + r.width * 0.45, r.y + 24, { steps: 70 }); await p.mouse.up(); await p.waitForTimeout(1300)
  const k = await p.locator('.pocket-canvas').boundingBox()
  await p.mouse.move(k.x + k.width * 0.2, k.y + k.height * 0.5, { steps: 30 }); await p.mouse.move(k.x + k.width * 0.75, k.y + k.height * 0.62, { steps: 45 }); await p.waitForTimeout(700)
  await p.locator('.goals button').nth(2).click(); await p.waitForTimeout(1700)
  await to('.con-board'); await p.waitForTimeout(1300)
  await p.locator('.con-row').nth(4).click(); await p.waitForTimeout(900); await p.locator('.con-row').nth(1).click(); await p.waitForTimeout(1600)
  await to('.story-stage'); await p.mouse.move(60, 500); await p.waitForTimeout(2600)
  for (let i = 1; i < 5; i++) { await p.locator('.st-prog button').nth(i).click(); await p.waitForTimeout(2300) }
}
await c.close(); await b.close()
writeFileSync('shots/tour/list.txt', list.map(([n, t], i) => `file '${n}'\nduration ${Math.max(0.001, (list[i + 1]?.[1] ?? t + 0.05) - t).toFixed(4)}`).join('\n'))
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-i', 'list.txt', '-vf', 'fps=30', '-c:v', 'libx264', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '../tour.mp4'], { cwd: 'shots/tour' })
console.log('frames', list.length)
