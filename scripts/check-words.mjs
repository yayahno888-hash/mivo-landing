// Fails when a protected term or a third-party brand slips into the site.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
const words = [/b[a]nk/g, /app[l]e pay/g, /goog[l]e pay/g, /\bvis[a]\b/g, /masterc[a]rd/g]
const roots = process.argv[2] ? [process.argv[2]] : ['src', 'public', 'index.html', 'impressum.html', 'datenschutz.html', 'SPEC.md'].filter((p) => existsSync(p))
let bad = 0
const walk = (p) => {
  if (statSync(p).isDirectory()) return readdirSync(p).forEach((f) => walk(join(p, f)))
  if (!/\.(tsx?|js|css|html|svg|json|txt|md)$/.test(p)) return
  const s = readFileSync(p, 'utf8').toLowerCase()
  for (const w of words)
    for (const m of s.matchAll(w)) {
      console.error(`${p}: … ${s.slice(Math.max(0, m.index - 30), m.index + 30).replace(/\s+/g, ' ')}`)
      bad++
    }
}
roots.forEach(walk)
if (bad) process.exit(1)
console.log('words ok:', roots.join(', '))
