// The API behind /api and the database under it: one Durable Object that holds the whole class.
// Needs a secret named ADMIN_PASSWORD. The database is created by the first deploy.
import { DurableObject } from 'cloudflare:workers'

const TABLES = [
  `CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, name_key TEXT NOT NULL UNIQUE, first TEXT NOT NULL, last TEXT NOT NULL, joined INTEGER NOT NULL, seen INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS events (id TEXT PRIMARY KEY, student_id TEXT NOT NULL, at INTEGER NOT NULL, type TEXT NOT NULL, case_no INTEGER, score INTEGER, data TEXT)`,
  `CREATE INDEX IF NOT EXISTS events_by_student ON events (student_id, at)`,
  `CREATE TABLE IF NOT EXISTS failed_logins (ip TEXT NOT NULL, at INTEGER NOT NULL)`
]
const TYPES = ['join', 'visit', 'start', 'finish']
const NAME = /^\p{L}[\p{L}\p{M} .'’-]{1,39}$/u
const MAX_BODY = 400_000, MAX_DATA = 20_000, MAX_EVENTS = 50, MIN_PASSWORD = 10
const DAY = 864e5, SESSION = DAY / 2, LOGIN_WINDOW = 9e5, LOGIN_TRIES = 10
const COOKIE = 'vet_admin'

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } })
const fail = (status, error) => json({ ok: false, error }, status)
const tidy = s => typeof s === 'string' ? s.normalize('NFC').trim().replace(/\s+/g, ' ') : ''
// "Babić" typed on one device and "babic" on another is the same student.
const nameKey = (first, last) => `${first} ${last}`.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')

async function sign(text, password) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(text)))].map(b => b.toString(16).padStart(2, '0')).join('')
}
function same(a, b) {
  let diff = a.length ^ b.length
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}
async function isAdmin(request, password) {
  const value = (request.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1) || ''
  const [until, mac] = value.split('.')
  return !!mac && +until > Date.now() && same(await sign('admin.' + until, password), mac)
}
const cookie = (value, age) => ({ 'set-cookie': `${COOKIE}=${value}; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}` })

async function readBody(request) {
  const text = await request.text()
  if (text.length > MAX_BODY) return null
  try { return JSON.parse(text) } catch { return null }
}

async function saveEvents(request, storage) {
  const body = await readBody(request), now = Date.now()
  const first = tidy(body?.first), last = tidy(body?.last)
  if (!NAME.test(first) || !NAME.test(last)) return fail(400, 'name')
  if (!Array.isArray(body.events) || !body.events.length || body.events.length > MAX_EVENTS) return fail(400, 'events')
  const events = []
  for (const e of body.events) {
    if (!e || typeof e.id !== 'string' || !/^[\w-]{16,40}$/.test(e.id) || !TYPES.includes(e.type)) return fail(400, 'event')
    const about = e.type === 'start' || e.type === 'finish'
    if (about && !(Number.isInteger(e.n) && e.n >= 1 && e.n <= 999)) return fail(400, 'case')
    if (e.type === 'finish' && !(Number.isInteger(e.score) && e.score >= 0 && e.score <= 10)) return fail(400, 'score')
    const data = e.type === 'finish' && e.data ? JSON.stringify(e.data) : null
    if (data?.length > MAX_DATA) return fail(400, 'data')
    // The browser sends how long ago it happened, so a wrong clock on a phone does not matter.
    const age = Math.min(Math.max(Number(e.age) || 0, 0), 60 * DAY)
    events.push([e.id, Math.round(now - age), e.type, about ? e.n : null, e.type === 'finish' ? e.score : null, data])
  }
  const key = nameKey(first, last), joined = Math.min(...events.map(e => e[1])), seen = Math.max(...events.map(e => e[1]))
  storage.transactionSync(() => {
    const { id } = storage.sql.exec(`INSERT INTO students (id, name_key, first, last, joined, seen) VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (name_key) DO UPDATE SET joined = min(joined, excluded.joined), seen = max(seen, excluded.seen) RETURNING id`,
      crypto.randomUUID(), key, first, last, joined, seen).one()
    for (const [eventId, ...rest] of events)
      storage.sql.exec('INSERT OR IGNORE INTO events (id, student_id, at, type, case_no, score, data) VALUES (?, ?, ?, ?, ?, ?, ?)', eventId, id, ...rest)
  })
  return json({ ok: true })
}

async function login(request, sql, password) {
  const ip = request.headers.get('cf-connecting-ip') || 'local', now = Date.now()
  sql.exec('DELETE FROM failed_logins WHERE at < ?', now - LOGIN_WINDOW)
  const tries = sql.exec('SELECT count(*) AS n FROM failed_logins WHERE ip = ?', ip).one().n
  if (tries >= LOGIN_TRIES) return fail(429, 'wait')
  const given = (await readBody(request))?.password
  // Compare signatures, not the passwords, so that timing reveals nothing.
  if (typeof given !== 'string' || !given || !same(await sign('login', given), await sign('login', password))) {
    sql.exec('INSERT INTO failed_logins (ip, at) VALUES (?, ?)', ip, now)
    return fail(401, 'password')
  }
  const until = String(now + SESSION)
  return json({ ok: true }, 200, cookie(until + '.' + await sign('admin.' + until, password), SESSION / 1000))
}

const parsed = rows => rows.map(({ data, ...row }) => ({ ...row, data: data ? JSON.parse(data) : null }))

async function admin(path, request, storage, password) {
  const { method } = request, { sql } = storage
  if (path === 'login' && method === 'POST') return login(request, sql, password)
  if (path === 'logout' && method === 'POST') return json({ ok: true }, 200, cookie('', 0))
  if (!await isAdmin(request, password)) return fail(401, 'login')

  if (path === 'students' && method === 'GET') {
    const students = sql.exec(`
      WITH tries AS (SELECT student_id, case_no, score, row_number() OVER (PARTITION BY student_id, case_no ORDER BY at DESC) AS latest FROM events WHERE type = 'finish'),
      totals AS (SELECT student_id, count(*) AS attempts, count(DISTINCT case_no) AS solved, avg(CASE WHEN latest = 1 THEN score END) AS average FROM tries GROUP BY student_id)
      SELECT s.id, s.first, s.last, s.joined, s.seen, coalesce(t.attempts, 0) AS attempts, coalesce(t.solved, 0) AS solved, t.average
      FROM students s LEFT JOIN totals t ON t.student_id = s.id ORDER BY s.seen DESC`).toArray()
    return json({ ok: true, students })
  }
  if (path === 'attempts' && method === 'GET') {
    const rows = sql.exec(`SELECT s.first, s.last, s.joined, s.seen, e.at, e.case_no, e.score, e.data
      FROM students s LEFT JOIN events e ON e.student_id = s.id AND e.type = 'finish' ORDER BY s.name_key, e.at`).toArray()
    return json({ ok: true, attempts: parsed(rows) })
  }
  const id = path.match(/^students\/([\w-]{36})$/)?.[1]
  if (id && method === 'GET') {
    const rows = sql.exec('SELECT at, type, case_no, score, data FROM events WHERE student_id = ? ORDER BY at DESC', id).toArray()
    return json({ ok: true, events: parsed(rows) })
  }
  if (id && method === 'DELETE') {
    storage.transactionSync(() => {
      sql.exec('DELETE FROM events WHERE student_id = ?', id)
      sql.exec('DELETE FROM students WHERE id = ?', id)
    })
    return json({ ok: true })
  }
  return fail(404, 'path')
}

async function api(request, storage, password) {
  const url = new URL(request.url), path = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '')
  const origin = request.headers.get('origin')
  if (request.method !== 'GET' && origin && origin !== url.origin) return fail(403, 'origin')
  if (path === 'events' && request.method === 'POST') return saveEvents(request, storage)
  if (!path.startsWith('admin/')) return fail(404, 'path')
  if (!password || password.length < MIN_PASSWORD) return fail(503, 'secret')
  return admin(path.slice(6), request, storage, password)
}

export class Records extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    for (const sql of TABLES) ctx.storage.sql.exec(sql)
  }
  async fetch(request) {
    try {
      return await api(request, this.ctx.storage, this.env.ADMIN_PASSWORD)
    } catch (e) {
      console.error(e)
      return fail(500, 'server')
    }
  }
}
