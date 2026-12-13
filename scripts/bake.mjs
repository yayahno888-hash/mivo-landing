// Dev server must run. Writes public/studio.bin (gzipped RGB9E5, cube 128..8, prefiltered reflections).
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
const p = await b.newPage()
await p.goto('http://localhost:5180/impressum.html')
const r = await p.evaluate(async () => (await import('/src/scene/studio.ts')).bakeStudio())
const z = gzipSync(Buffer.from(r), { level: 9 })
writeFileSync('public/studio.bin', z)
console.log('raw', r.length, 'gz', z.length)
await b.close()
