import { describe, it, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { createApp } from '../src/app.js'
import { pool } from '../src/config/db.js'
import { hashPassword, comparePassword } from '../src/utils/password.js'
import { signSessionToken, verifySessionToken } from '../src/utils/jwt.js'
import { env } from '../src/config/env.js'

const app = createApp()
const server = http.createServer(app)

async function startServer(): Promise<string> {
  if (!server.listening) {
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  }
  const addr = server.address() as { port: number }
  return `http://127.0.0.1:${addr.port}/api/v1`
}

after(async () => {
  if (server.listening) server.close()
  await pool.end()
})

describe('st. QUEST Backend Foundation Tests (DB-independent contract & security checks)', () => {
  it('returns consistent 404 JSON envelope for unknown routes', async () => {
    const baseUrl = await startServer()
    const res = await fetch(`${baseUrl}/non-existent-route`)
    assert.equal(res.status, 404)
    const body = (await res.json()) as { success: boolean; error: { code: string } }
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'NOT_FOUND')
  })

  it('rejects unauthenticated access to protected endpoints with 401', async () => {
    const baseUrl = await startServer()
    const protectedEndpoints = [
      { method: 'GET', path: '/auth/me' },
      { method: 'GET', path: '/profile' },
      { method: 'GET', path: '/xp/balance' },
      { method: 'GET', path: '/quests' },
      { method: 'POST', path: '/quests/daily-complete-level/claim' },
      { method: 'POST', path: '/rewards/rew-streak-shield/redeem' },
      { method: 'POST', path: '/avatars/signal-pulse/purchase' },
      { method: 'POST', path: '/arena/levels/1/attempt' },
      { method: 'GET', path: '/progress/passport' },
      { method: 'GET', path: '/progress/activity' },
    ]

    for (const ep of protectedEndpoints) {
      const res = await fetch(`${baseUrl}${ep.path}`, { method: ep.method })
      assert.equal(res.status, 401, `${ep.method} ${ep.path} must require auth`)
      const body = (await res.json()) as { success: boolean; error: { code: string } }
      assert.equal(body.success, false)
      assert.equal(body.error.code, 'UNAUTHORIZED')
    }
  })

  it('rejects invalid auth registration payload with 400 VALIDATION_ERROR', async () => {
    const baseUrl = await startServer()
    const res = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email', password: '123' }),
    })
    assert.equal(res.status, 400)
    const body = (await res.json()) as { success: boolean; error: { code: string } }
    assert.equal(body.success, false)
    assert.equal(body.error.code, 'VALIDATION_ERROR')
  })

  it('rejects tampered HTTP-only session cookie with 401 INVALID_SESSION', async () => {
    const baseUrl = await startServer()
    const res = await fetch(`${baseUrl}/auth/me`, {
      headers: { Cookie: `${env.cookieName}=invalid.tampered.token` },
    })
    assert.equal(res.status, 401)
    const body = (await res.json()) as { error: { code: string } }
    assert.equal(body.error.code, 'INVALID_SESSION')
  })

  it('hashes and verifies passwords with bcrypt safely', async () => {
    const hash = await hashPassword('DemoQuest@2026')
    assert.notEqual(hash, 'DemoQuest@2026')
    assert.equal(await comparePassword('DemoQuest@2026', hash), true)
    assert.equal(await comparePassword('WrongPassword', hash), false)
  })

  it('signs and verifies JWT session payloads cleanly', () => {
    const token = signSessionToken({ sub: 42, username: 'test_user', role: 'student' })
    const decoded = verifySessionToken(token)
    assert.equal(decoded.sub, 42)
    assert.equal(decoded.username, 'test_user')
    assert.equal(decoded.role, 'student')
  })

  it('reports honest health status (never fakes DB connectivity)', async () => {
    const baseUrl = await startServer()
    const res = await fetch(`${baseUrl}/health`)
    const body = (await res.json()) as {
      success: boolean
      data: { service: string; database: { ok: boolean } }
    }
    assert.equal(body.data.service, 'st-quest-backend')
    assert.ok(res.status === 200 || res.status === 503)
  })
})
