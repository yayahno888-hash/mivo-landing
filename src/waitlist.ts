export type Answers = { salary: string | null; features: string[]; premium: number | null }
export type Mode = 'live' | 'test' | 'closed'

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
const TEST_KEY = 'mivo-waitlist-test'

/**
 * live: public address with a database. test: this computer only, entries stay in this browser
 * and never reach the real list. closed: public address without a database.
 */
export function mode(): Mode {
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return 'test'
  return URL && KEY ? 'live' : 'closed'
}

export const validEmail = (v: string) => v.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(v)

/** Resolves when the entry is stored. A known address resolves too, so nobody can probe who is on the list. */
export async function join(email: string, answers: Answers): Promise<void> {
  const address = email.trim().toLowerCase()
  const m = mode()
  if (m === 'closed') throw new Error('closed')
  if (m === 'test') {
    await new Promise((r) => setTimeout(r, 700))
    const list = JSON.parse(localStorage.getItem(TEST_KEY) ?? '[]') as { email: string }[]
    if (list.some((e) => e.email === address)) return
    localStorage.setItem(TEST_KEY, JSON.stringify([...list, { email: address, consent: true, ...answers, at: new Date().toISOString() }]))
    return
  }
  const r = await fetch(`${URL}/rest/v1/rpc/join_waitlist`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: KEY! },
    body: JSON.stringify({ p_email: address, p_consent: true, p_salary: answers.salary, p_features: answers.features, p_premium: answers.premium }),
    signal: AbortSignal.timeout(12000),
  })
  if (!r.ok) throw new Error(`waitlist ${r.status}`)
}
