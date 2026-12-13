// Dev server must run. Renders the stills shown while the live scene loads.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
mkdirSync('shots', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
for (const [name, w, h, dpr, crop] of [['land', 2000, 900, 1.5, { x: 882, width: 1040 }], ['tab', 768, 1024, 1.4], ['phone', 390, 844, 2]]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: 'reduce' })
  await p.goto('http://localhost:5180/')
  await p.waitForSelector('.is-ready')
  await p.addStyleTag({ content: '.copy,.nav,.motion-pill,.scroll-cue,.poster{display:none!important}' })
  await p.waitForTimeout(1500)
  await p.screenshot({ path: `shots/poster-${name}.png`, clip: { x: 0, y: 0, width: w, height: h, ...crop } })
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', `shots/poster-${name}.png`, '-c:v', 'libwebp', '-quality', '80', `public/poster-${name}.webp`])
  await p.close()
}
await b.close()
