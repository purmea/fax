// Compteur de vues du site (fonction Vercel). Le total est gardé dans Redis
// (Upstash, branché depuis Vercel → Storage). Les identifiants restent côté
// serveur : le navigateur ne voit que le nombre.
//   GET  /api/views → { views }        (lecture seule)
//   POST /api/views → { views }        (compte une vue de plus)

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const KEY = 'x_x:views'

async function redis(cmd: string[]) {
  const r = await fetch(`${URL_}/${cmd.map(encodeURIComponent).join('/')}`, { headers: { Authorization: `Bearer ${TOKEN}` } })
  if (!r.ok) throw new Error(`redis ${r.status}`)
  return (await r.json()).result
}

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
})

export async function GET() {
  if (!URL_ || !TOKEN) return json({ error: 'not configured' }, 503)
  try { return json({ views: Number(await redis(['get', KEY])) || 0 }) } catch { return json({ error: 'unavailable' }, 502) }
}

export async function POST() {
  if (!URL_ || !TOKEN) return json({ error: 'not configured' }, 503)
  try { return json({ views: Number(await redis(['incr', KEY])) }) } catch { return json({ error: 'unavailable' }, 502) }
}
