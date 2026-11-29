// Compteur de vues du site (fonction Vercel). Le total est gardé dans Redis,
// branché depuis Vercel → Storage. Deux types de Redis sont acceptés :
//  - « Upstash for Redis » : variables KV_REST_API_URL / KV_REST_API_TOKEN
//    (ou UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN) ;
//  - « Redis » (Redis Cloud) : variable REDIS_URL.
// Les identifiants restent côté serveur : le navigateur ne voit que le nombre.
//   GET  /api/views → { views }        (lecture seule)
//   POST /api/views → { views }        (compte une vue de plus)
// Sans base branchée : réponse normale { views: null, configured: false }
// (pas une erreur — le compteur reste simplement caché sur le site).
import { createClient } from 'redis'

const REST_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const REST_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
const REDIS_URL = process.env.REDIS_URL || process.env.KV_URL
const KEY = 'x_x:views'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
})

async function rest(cmd: string[]) {
  const r = await fetch(`${REST_URL}/${cmd.map(encodeURIComponent).join('/')}`, { headers: { Authorization: `Bearer ${REST_TOKEN}` } })
  if (!r.ok) throw new Error(`redis rest ${r.status}`)
  return (await r.json()).result
}

// Une connexion gardée entre deux appels quand la fonction reste chaude.
let tcp: ReturnType<typeof createClient> | null = null
async function client() {
  if (!tcp) {
    // un seul essai de connexion (pas de reconnexion infinie qui bloquerait la fonction)
    tcp = createClient({ url: REDIS_URL, socket: { connectTimeout: 4000, reconnectStrategy: false } })
    tcp.on('error', () => { /* signalé par l'appel lui-même */ })
  }
  if (!tcp.isOpen) await tcp.connect()
  return tcp
}

async function run(op: 'get' | 'incr') {
  if (REST_URL && REST_TOKEN) return Number(await rest([op, KEY])) || 0
  if (REDIS_URL) {
    const c = await client()
    return Number(op === 'incr' ? await c.incr(KEY) : await c.get(KEY)) || 0
  }
  return null
}

const within = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('timeout')), ms))])

async function handle(op: 'get' | 'incr') {
  try {
    const views = await within(run(op), 6000)
    if (views === null) return json({ views: null, configured: false })
    return json({ views })
  } catch (e) {
    console.error('views:', e instanceof Error ? e.message : e)
    tcp?.disconnect().catch(() => {}); tcp = null
    return json({ error: 'unavailable' }, 502)
  }
}

export const GET = () => handle('get')
export const POST = () => handle('incr')
