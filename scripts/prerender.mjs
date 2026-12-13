// Runs after `vite build`: writes the rendered page into dist/index.html, so text shows before any script runs.
import { createServer } from 'vite'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
const { App } = await server.ssrLoadModule('/src/App.tsx')
const { createElement } = await import('react')
const { renderToString } = await import('react-dom/server')
const body = renderToString(createElement(App))
await server.close()
const fonts = readdirSync('dist/assets').filter((f) => /-latin-wght-normal.*\.woff2$/.test(f))
if (fonts.length !== 2) throw new Error('expected two latin fonts, got ' + fonts)
const html = readFileSync('dist/index.html', 'utf8')
const out = html
  .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  .replace('</title>', () => '</title>' + fonts.map((f) => `<link rel="preload" href="${process.env.BASE_PATH || '/'}assets/${f}" as="font" type="font/woff2" crossorigin>`).join(''))
if (out.length < html.length + 5000) throw new Error('prerender did not land in the page')
writeFileSync('dist/index.html', out)
console.log('prerendered', Math.round(out.length / 1024), 'kB')
