import { createHmac, timingSafeEqual } from 'node:crypto'

const SECRET = process.env.AUTH_SECRET || 'lms-dev-secret'
const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7

const base64url = (value) => Buffer.from(value).toString('base64url')

function sign(data) {
  return createHmac('sha256', SECRET).update(data).digest('base64url')
}

export function createToken(payload, ttlSeconds = DEFAULT_TTL_SECONDS) {
  const body = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  }
  const encoded = base64url(JSON.stringify(body))
  return `${encoded}.${sign(encoded)}`
}

export function readToken(token) {
  if (!token || typeof token !== 'string') return null
  const [encoded, signature] = token.split('.')
  if (!encoded || !signature) return null

  const expected = Buffer.from(sign(encoded))
  const actual = Buffer.from(signature)
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}
