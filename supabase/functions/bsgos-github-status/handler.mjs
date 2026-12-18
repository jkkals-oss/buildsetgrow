import { Buffer } from 'node:buffer'
import { createPrivateKey, sign } from 'node:crypto'
import { isAuthorizedOperator } from '../_shared/bsgos-operator.ts'

const API = 'https://api.github.com'
const MAX_REPOS = 500
const permittedOrigins = new Set(['https://buildsetgrow.com', 'https://www.buildsetgrow.com'])
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url')
const validId = value => typeof value === 'string' && /^[1-9]\d{0,19}$/.test(value)
class SafeError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status }
}

export function appJwt(appId, pem, now = Date.now()) {
  const iat = Math.floor(now / 1000) - 60
  const input = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iat, exp: iat + 9 * 60, iss: appId })}`
  return `${input}.${sign('RSA-SHA256', Buffer.from(input), createPrivateKey(pem)).toString('base64url')}`
}

function config(env) {
  const appId = env('BSG_GITHUB_APP_ID')
  const installation = env('BSG_GITHUB_INSTALLATION_ID')
  // The stored secret may be a full multi-line PEM, a flattened single-line PEM,
  // or the bare base64 key body; re-frame without altering the key material.
  const raw = env('BSG_GITHUB_PRIVATE_KEY')?.replace(/\\n/g, '\n').trim()
  let privateKey = raw
  if (raw && !raw.includes('\n')) {
    const base64 = raw.replace(/-----BEGIN [A-Z ]+-----/g, '').replace(/-----END [A-Z ]+-----/g, '').replace(/\s+/g, '')
    const framed = label => ['-----BEGIN ' + label + '-----', ...(base64.match(/.{1,64}/g) ?? []), '-----END ' + label + '-----', ''].join('\n')
    privateKey = framed('RSA PRIVATE KEY')
    try { createPrivateKey({ key: privateKey, format: 'pem' }) } catch { privateKey = framed('PRIVATE KEY') }
  }
  if (!validId(appId) || !validId(installation) || !privateKey) throw new SafeError('NOT_CONFIGURED', 503)
  return { appId, installation, privateKey }
}

function authConfig(env) {
  const url = env('SUPABASE_URL')
  let key = env('SUPABASE_PUBLISHABLE_KEY') || env('SUPABASE_ANON_KEY')
  if (!key && env('SUPABASE_PUBLISHABLE_KEYS')) {
    try { key = JSON.parse(env('SUPABASE_PUBLISHABLE_KEYS')).default } catch { /* fail closed */ }
  }
  if (!url || !key || !url.startsWith('https://')) throw new SafeError('AUTH_NOT_CONFIGURED', 503)
  return { url: url.replace(/\/$/, ''), key }
}

async function checkedFetch(fetcher, url, options, code, status = 502) {
  let response
  try { response = await fetcher(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(8000) }) }
  catch { throw new SafeError(code, status) }
  if (!response.ok) throw new SafeError(code, status)
  try { return await response.json() } catch { throw new SafeError(code, status) }
}

async function verifyOperator(req, env, fetcher) {
  const authorization = req.headers.get('authorization') || ''
  if (!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(authorization)) throw new SafeError('UNAUTHORIZED', 401)
  const { url, key } = authConfig(env)
  const user = await checkedFetch(fetcher, `${url}/auth/v1/user`, {
    method: 'GET', headers: { authorization, apikey: key },
  }, 'UNAUTHORIZED', 401)
  if (!isAuthorizedOperator(user)) throw new SafeError('FORBIDDEN', 403)
}

const ghHeaders = token => ({
  authorization: `Bearer ${token}`, accept: 'application/vnd.github+json',
  'x-github-api-version': '2026-03-10', 'user-agent': 'bsgOS-readonly-connector',
})

async function listRepositories(env, fetcher) {
  const { appId, installation, privateKey } = config(env)
  let jwt
  try { jwt = appJwt(appId, privateKey) } catch { throw new SafeError('INVALID_APP_KEY', 503) }
  const grant = await checkedFetch(fetcher, `${API}/app/installations/${installation}/access_tokens`, {
    method: 'POST', headers: { ...ghHeaders(jwt), 'content-type': 'application/json' },
    body: JSON.stringify({ permissions: { metadata: 'read' } }),
  }, 'GITHUB_AUTH_FAILED')
  if (typeof grant.token !== 'string' || grant.permissions?.metadata !== 'read' ||
      Object.entries(grant.permissions).some(([name, level]) => name !== 'metadata' || level !== 'read')) {
    throw new SafeError('GITHUB_SCOPE_MISMATCH', 502)
  }
  const repositories = []
  let total = 0
  for (let page = 1; page <= 5; page++) {
    const result = await checkedFetch(fetcher, `${API}/installation/repositories?per_page=100&page=${page}`, {
      method: 'GET', headers: ghHeaders(grant.token),
    }, 'GITHUB_READ_FAILED')
    if (!Array.isArray(result.repositories) || !Number.isSafeInteger(result.total_count) || result.total_count < 0 || result.repositories.length > 100) {
      throw new SafeError('GITHUB_INVALID_RESPONSE', 502)
    }
    total = result.total_count
    for (const repo of result.repositories) {
      if (!Number.isSafeInteger(repo.id) || typeof repo.full_name !== 'string' ||
          !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo.full_name) ||
          typeof repo.private !== 'boolean' || typeof repo.default_branch !== 'string') {
        throw new SafeError('GITHUB_INVALID_RESPONSE', 502)
      }
      repositories.push({ id: repo.id, fullName: repo.full_name, private: repo.private, defaultBranch: repo.default_branch })
    }
    if (result.repositories.length < 100 || repositories.length >= total) break
  }
  return { status: 'connected', access: 'metadata-read', repositories, total, truncated: total > MAX_REPOS || total > repositories.length }
}

export function makeHandler({ env, fetcher = fetch }) {
  return async function handler(req) {
    const origin = req.headers.get('origin')
    const extra = (env('BSG_GITHUB_ALLOWED_ORIGINS') || '').split(',').map(s => s.trim()).filter(s => {
      try { const u = new URL(s); return u.protocol === 'https:' && u.origin === s } catch { return false }
    })
    const allowed = !origin || permittedOrigins.has(origin) || extra.includes(origin)
    const headers = {
      'content-type': 'application/json', 'cache-control': 'no-store', vary: 'Origin',
      ...(origin && allowed ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': 'POST, OPTIONS' } : {}),
    }
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers })
    if (!allowed) return json({ code: 'ORIGIN_DENIED' }, 403)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (req.method !== 'POST') return json({ code: 'METHOD_NOT_ALLOWED' }, 405)
    try {
      await verifyOperator(req, env, fetcher)
      return json(await listRepositories(env, fetcher))
    } catch (error) {
      // Never relay provider messages, credentials, keys, or request URLs.
      return error instanceof SafeError ? json({ code: error.code }, error.status) : json({ code: 'UNAVAILABLE' }, 503)
    }
  }
}
