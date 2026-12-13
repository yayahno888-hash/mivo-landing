// The two modes that localhost never shows. The database is a stand-in: no request leaves this computer.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
const b = await chromium.launch({ channel: 'chrome' })
const run = async (name, base, reply) => {
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } })
  const sent = []
  await p.route('**/rest/v1/**', (r) => {
    sent.push([r.request().headers().apikey, r.request().postDataJSON()])
    return reply ? r.fulfill({ status: reply, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } }) : r.abort()
  })
  await p.goto(base + '#warteliste'); await p.waitForSelector('#mail', { state: 'attached' }); await p.waitForTimeout(1500)
  await p.locator('#mail').fill('A@Example.com'); await p.locator('.tk-ok input').check({ force: true }); await p.locator('.tk-row button').click(); await p.waitForTimeout(1500)
  console.log(name, '|', await p.evaluate(() => [...document.querySelectorAll('.tk-done h3,.tk-bad,.wait-test')].map((e) => e.textContent).filter(Boolean).join(' / ')), '| sent', JSON.stringify(sent.at(-1)), '| local copy', await p.evaluate(() => localStorage.getItem('mivo-waitlist-test')))
  await p.close()
}
await run('closed', 'http://mivo.localhost:5181/')
process.env.VITE_SUPABASE_URL = 'http://db.localhost:9'
process.env.VITE_SUPABASE_PUBLISHABLE_KEY = 'test-key'
const s = await createServer({ server: { port: 5190, strictPort: true }, logLevel: 'error', cacheDir: 'node_modules/.vite-waitlist' })
await s.listen()
for (const [n, r] of [['live ok', 204], ['live server error', 500], ['live offline', 0]]) await run(n, 'http://mivo.localhost:5190/', r)
await s.close(); await b.close()
