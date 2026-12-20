import { describe, it, after } from 'node:test'
import assert from 'node:assert/strict'
import type { RowDataPacket } from 'mysql2/promise'
import { pool, withTransaction } from '../src/config/db.js'

const BASE_URL = 'http://127.0.0.1:4000/api/v1'
const TS = Date.now()
const TEST_PASS = 'LiveQaPass@2026!'

const acctA = {
  email: `qa_a_${TS}@stquest.local`,
  username: `qa_a_${TS}`.slice(0, 32),
  displayName: 'QA Student Alpha',
  college: 'QA Test Institute',
  branch: 'CSE',
  id: 0,
  cookie: '',
}

const acctB = {
  email: `qa_b_${TS}@stquest.local`,
  username: `qa_b_${TS}`.slice(0, 32),
  displayName: 'QA Student Beta',
  college: 'Beta Engineering College',
  branch: 'ECE',
  id: 0,
  cookie: '',
}

let createdDoubtId = 0
let createdAnswerByBId = 0
let createdSquadId = 0
let level1DbId = 0
let level2DbId = 0
let spendableAfterQuests = 0
let lifetimeAfterQuests = 0

function extractSessionCookie(res: Response): string {
  const raw = res.headers.getSetCookie?.() ?? []
  for (const entry of raw) {
    if (entry.startsWith('stquest_session=')) {
      return entry.split(';')[0]
    }
  }
  const fallback = res.headers.get('set-cookie') ?? ''
  return fallback.split(';')[0]
}

async function apiJson<T = Record<string, unknown>>(
  path: string,
  options: { method?: string; cookie?: string; body?: unknown } = {},
): Promise<{ status: number; json: { success: boolean; data: T; error: { code: string; message: string; details?: unknown } | null }; rawCookie: string; res: Response }> {
  const headers: Record<string, string> = {}
  if (options.cookie) headers.Cookie = options.cookie
  if (options.body !== undefined) headers['Content-Type'] = 'application/json'

  const res = await fetch(`${BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })
  const json = (await res.json()) as {
    success: boolean
    data: T
    error: { code: string; message: string; details?: unknown } | null
  }
  return { status: res.status, json, rawCookie: extractSessionCookie(res), res }
}

after(async () => {
  // Clean up ONLY temporary records created by this test run
  const ids = [acctA.id, acctB.id].filter((id) => id > 0)
  if (createdSquadId > 0) {
    await pool.query('DELETE FROM squads WHERE id = ?', [createdSquadId]).catch(() => undefined)
  }
  if (ids.length > 0) {
    await pool.query('DELETE FROM users WHERE id IN (?, ?)', [ids[0] ?? 0, ids[1] ?? 0]).catch(() => undefined)
  }
  await pool.end()
})

describe('st. QUEST — 12 Live MySQL Integration Tests (Real Database)', () => {
  it('1. Registers two accounts, sets HTTP-only cookie, verifies DB rows & rejects duplicates/bad login', async () => {
    const regA = await apiJson<{ user: { id: number; email: string } }>('/auth/register', {
      method: 'POST',
      body: {
        email: acctA.email,
        username: acctA.username,
        password: TEST_PASS,
        displayName: acctA.displayName,
        college: acctA.college,
        branch: acctA.branch,
      },
    })
    assert.equal(regA.status, 201, JSON.stringify(regA.json))
    acctA.id = regA.json.data.user.id
    acctA.cookie = regA.rawCookie
    assert.ok(acctA.cookie.startsWith('stquest_session='))
    const setCookieHeader = regA.res.headers.get('set-cookie') ?? ''
    assert.ok(/httponly/i.test(setCookieHeader), 'Session cookie must be HttpOnly')
    assert.ok(!JSON.stringify(regA.json).includes('password_hash'), 'Must never expose password_hash')

    // Direct DB verification
    const [uRows] = await pool.query<RowDataPacket[]>('SELECT id, password_hash FROM users WHERE id = ?', [acctA.id])
    assert.equal(uRows.length, 1)
    assert.ok(String(uRows[0].password_hash).startsWith('$2'), 'Password must be bcrypt-hashed in MySQL')

    // Duplicate registration rejected
    const dup = await apiJson('/auth/register', {
      method: 'POST',
      body: { email: acctA.email, username: acctA.username, password: TEST_PASS, displayName: 'Dup' },
    })
    assert.equal(dup.status, 409)

    // Register Account B
    const regB = await apiJson<{ user: { id: number } }>('/auth/register', {
      method: 'POST',
      body: {
        email: acctB.email,
        username: acctB.username,
        password: TEST_PASS,
        displayName: acctB.displayName,
        college: acctB.college,
        branch: acctB.branch,
      },
    })
    assert.equal(regB.status, 201)
    acctB.id = regB.json.data.user.id
    acctB.cookie = regB.rawCookie

    // Wrong password rejected
    const badLogin = await apiJson('/auth/login', {
      method: 'POST',
      body: { email: acctA.email, password: 'WrongPassword!' },
    })
    assert.equal(badLogin.status, 401)
  })

  it('2. Restores session via HTTP-only cookie and invalidates on logout', async () => {
    const me = await apiJson<{ user: { id: number; email: string } }>('/auth/me', {
      cookie: acctA.cookie,
    })
    assert.equal(me.status, 200)
    assert.equal(Number(me.json.data.user.id), acctA.id)
    assert.ok(!JSON.stringify(me.json).includes('password_hash'))

    const out = await apiJson('/auth/logout', { method: 'POST', cookie: acctA.cookie })
    assert.equal(out.status, 200)
    const clearedCookie = out.res.headers.get('set-cookie') ?? ''
    assert.ok(/stquest_session=;|Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(clearedCookie))

    // Unauthenticated call returns 401
    const unauth = await apiJson('/auth/me')
    assert.equal(unauth.status, 401)

    // Log back in cleanly for remaining tests
    const loginA = await apiJson('/auth/login', {
      method: 'POST',
      body: { email: acctA.email, password: TEST_PASS },
    })
    assert.equal(loginA.status, 200)
    acctA.cookie = loginA.rawCookie
  })

  it('3. Grades quiz server-side, persists completion & XP in MySQL, hides answers before submit, prevents duplicate XP', async () => {
    const levelsRes = await apiJson<{ levels: { id: number; level_slug: string; xp_reward: number }[] }>(
      '/arena/subjects/dsa/topics/arrays/levels',
      { cookie: acctA.cookie },
    )
    assert.equal(levelsRes.status, 200)
    const lvl1 = levelsRes.json.data.levels.find((l) => l.level_slug === 'lvl-1')
    const lvl2 = levelsRes.json.data.levels.find((l) => l.level_slug === 'lvl-2')
    assert.ok(lvl1 && lvl2, 'Seeded DSA -> Arrays lvl-1 and lvl-2 must exist in MySQL')
    level1DbId = Number(lvl1.id)
    level2DbId = Number(lvl2.id)

    // Must NOT leak correct_index before submission
    const detail = await apiJson<{ questions: Record<string, unknown>[] }>(
      `/arena/levels/${level1DbId}`,
      { cookie: acctA.cookie },
    )
    assert.equal(detail.status, 200)
    assert.equal('correct_index' in detail.json.data.questions[0], false)

    // Submit correct answer for lvl-1 (seeded index 2) + malicious fake xp field (ignored by server!)
    const attempt1 = await apiJson<{ score: number; stars: number; xpAwarded: number }>(
      `/arena/levels/${level1DbId}/attempt`,
      { method: 'POST', cookie: acctA.cookie, body: { answers: [2], xp: 999999, score: 99 } },
    )
    assert.equal(attempt1.status, 200)
    assert.equal(attempt1.json.data.score, 1)
    assert.equal(attempt1.json.data.stars, 3)
    assert.equal(attempt1.json.data.xpAwarded, 120) // 60 base + 3*20 stars

    // Replay same lvl-1 -> 0 extra XP
    const replay = await apiJson<{ xpAwarded: number }>(
      `/arena/levels/${level1DbId}/attempt`,
      { method: 'POST', cookie: acctA.cookie, body: { answers: [2] } },
    )
    assert.equal(replay.status, 200)
    assert.equal(replay.json.data.xpAwarded, 0)

    // Complete lvl-2 (seeded index 1) -> +120 XP
    const attempt2 = await apiJson<{ xpAwarded: number; stars: number }>(
      `/arena/levels/${level2DbId}/attempt`,
      { method: 'POST', cookie: acctA.cookie, body: { answers: [1] } },
    )
    assert.equal(attempt2.status, 200)
    assert.equal(attempt2.json.data.xpAwarded, 120)

    // Verify real MySQL rows directly
    const [progRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM user_level_progress WHERE user_id = ? AND completed = 1',
      [acctA.id],
    )
    assert.equal(Number(progRows[0].cnt), 2)

    const [balRows] = await pool.query<RowDataPacket[]>(
      'SELECT spendable_xp, lifetime_xp FROM xp_balances WHERE user_id = ?',
      [acctA.id],
    )
    assert.equal(Number(balRows[0].spendable_xp), 240)
    assert.equal(Number(balRows[0].lifetime_xp), 240)
  })

  it('4. Auto-tracks quest progress, claims rewards, reveals mystery quest, blocks duplicate claims', async () => {
    const qRes = await apiJson<{
      quests: { id: string; progress_value: number; is_claimed: number }[]
    }>('/quests', { cookie: acctA.cookie })
    assert.equal(qRes.status, 200)
    const dailyLvl = qRes.json.data.quests.find((q) => q.id === 'daily-complete-level')
    assert.ok(dailyLvl && Number(dailyLvl.progress_value) >= 1, 'Level clear must auto-track quest')

    // Claim daily-complete-level (+75 XP)
    const claim1 = await apiJson<{ xpAwarded: number }>('/quests/daily-complete-level/claim', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(claim1.status, 200)
    assert.equal(claim1.json.data.xpAwarded, 75)

    // Duplicate claim rejected (409)
    const dupClaim = await apiJson('/quests/daily-complete-level/claim', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(dupClaim.status, 409)

    // Mystery quest cannot be claimed before reveal
    const sealedAttempt = await apiJson('/quests/mystery-perfect-quiz/claim', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(sealedAttempt.status, 409)

    // Reveal then claim mystery quest (+150 XP)
    const reveal = await apiJson('/quests/mystery-perfect-quiz/reveal', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(reveal.status, 200)

    const claimMystery = await apiJson<{ xpAwarded: number }>(
      '/quests/mystery-perfect-quiz/claim',
      { method: 'POST', cookie: acctA.cookie },
    )
    assert.equal(claimMystery.status, 200)
    assert.equal(claimMystery.json.data.xpAwarded, 150)

    // Verify quest_claims rows in MySQL
    const [claimRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM quest_claims WHERE user_id = ?',
      [acctA.id],
    )
    assert.equal(Number(claimRows[0].cnt), 2)

    spendableAfterQuests = 240 + 75 + 150 // 465
    lifetimeAfterQuests = 465
  })

  it('5. Creates doubt, blocks duplicate doubt, enforces peer answer XP rules, toggles helpful/save', async () => {
    const title = `QA Binary Search Overflow ${TS}`
    const create = await apiJson<{ id: number; xpAwarded: number }>('/doubts', {
      method: 'POST',
      cookie: acctA.cookie,
      body: {
        subjectId: 'dsa',
        topicId: 'arrays',
        title,
        description: 'Why does mid = left + (right - left) / 2 avoid integer overflow?',
        codeSnippet: 'const mid = left + Math.floor((right - left) / 2)',
      },
    })
    assert.equal(create.status, 201)
    assert.equal(create.json.data.xpAwarded, 15)
    createdDoubtId = Number(create.json.data.id)

    // Duplicate doubt blocked (409)
    const dupDoubt = await apiJson('/doubts', {
      method: 'POST',
      cookie: acctA.cookie,
      body: {
        subjectId: 'dsa',
        topicId: 'arrays',
        title,
        description: 'Duplicate retry',
      },
    })
    assert.equal(dupDoubt.status, 409)

    // Answering OWN doubt earns 0 XP
    const selfAns = await apiJson<{ xpAwarded: number }>(`/doubts/${createdDoubtId}/answers`, {
      method: 'POST',
      cookie: acctA.cookie,
      body: { approachLabel: 'Self Note', content: 'Testing zero XP on own doubt.' },
    })
    assert.equal(selfAns.status, 201)
    assert.equal(selfAns.json.data.xpAwarded, 0)

    // Account B answers Account A's doubt -> +25 XP
    const peerAns1 = await apiJson<{ id: number; xpAwarded: number }>(
      `/doubts/${createdDoubtId}/answers`,
      {
        method: 'POST',
        cookie: acctB.cookie,
        body: { approachLabel: 'Bit Shift', content: 'Use (left + right) >>> 1 in Java/JS.' },
      },
    )
    assert.equal(peerAns1.status, 201)
    assert.equal(peerAns1.json.data.xpAwarded, 25)
    createdAnswerByBId = Number(peerAns1.json.data.id)

    // Account B posts a second answer -> 0 XP (anti-farming!)
    const peerAns2 = await apiJson<{ xpAwarded: number }>(
      `/doubts/${createdDoubtId}/answers`,
      {
        method: 'POST',
        cookie: acctB.cookie,
        body: { approachLabel: 'Alt', content: 'Extra tip without extra XP.' },
      },
    )
    assert.equal(peerAns2.status, 201)
    assert.equal(peerAns2.json.data.xpAwarded, 0)

    // Account A marks helpful & saves
    const helpful = await apiJson<{ helpful: boolean }>(
      `/doubts/answers/${createdAnswerByBId}/helpful`,
      { method: 'POST', cookie: acctA.cookie },
    )
    assert.equal(helpful.status, 200)
    assert.equal(helpful.json.data.helpful, true)

    const saved = await apiJson<{ saved: boolean }>(
      `/doubts/answers/${createdAnswerByBId}/save`,
      { method: 'POST', cookie: acctA.cookie },
    )
    assert.equal(saved.status, 200)
    assert.equal(saved.json.data.saved, true)

    spendableAfterQuests += 15 // 480
    lifetimeAfterQuests += 15 // 480
  })

  it('6. Submits follow-up and stores both student and demo mock reply rows in MySQL', async () => {
    const fu = await apiJson<{ studentMessage: { id: number }; replyMessage: { id: number } }>(
      `/doubts/${createdDoubtId}/follow-ups`,
      {
        method: 'POST',
        cookie: acctA.cookie,
        body: { messageText: 'Can you trace an overflow edge case?' },
      },
    )
    assert.equal(fu.status, 201)

    const [fuRows] = await pool.query<RowDataPacket[]>(
      'SELECT role FROM doubt_follow_ups WHERE doubt_id = ? ORDER BY id ASC',
      [createdDoubtId],
    )
    assert.equal(fuRows.length, 2)
    assert.equal(fuRows[0].role, 'student')
    assert.equal(fuRows[1].role, 'instant')
  })

  it('7. Creates squad, blocks non-member mutations (403), allows join/goal/message/leave', async () => {
    const created = await apiJson<{ id: number }>('/squads', {
      method: 'POST',
      cookie: acctA.cookie,
      body: {
        name: `QA Squad ${TS}`,
        description: 'Live MySQL integration test squad',
        avatarId: 'orbit-spark',
        subjectIds: ['dsa'],
        weeklyGoalXp: 1500,
      },
    })
    assert.equal(created.status, 201)
    createdSquadId = Number(created.json.data.id)

    // Non-member (Account B) cannot update goal or post message
    const blockedGoal = await apiJson(`/squads/${createdSquadId}/goal`, {
      method: 'PATCH',
      cookie: acctB.cookie,
      body: { weeklyGoalXp: 9999 },
    })
    assert.equal(blockedGoal.status, 403)

    const blockedMsg = await apiJson(`/squads/${createdSquadId}/messages`, {
      method: 'POST',
      cookie: acctB.cookie,
      body: { messageText: 'Should fail' },
    })
    assert.equal(blockedMsg.status, 403)

    // Join, update goal, message, then leave
    const join = await apiJson(`/squads/${createdSquadId}/join`, { method: 'POST', cookie: acctB.cookie })
    assert.equal(join.status, 200)

    const msg = await apiJson(`/squads/${createdSquadId}/messages`, {
      method: 'POST',
      cookie: acctB.cookie,
      body: { messageText: 'Joined via live MySQL test!' },
    })
    assert.equal(msg.status, 201)

    const [msgRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM squad_messages WHERE squad_id = ?',
      [createdSquadId],
    )
    assert.equal(Number(msgRows[0].cnt), 1)

    const leave = await apiJson(`/squads/${createdSquadId}/leave`, { method: 'POST', cookie: acctB.cookie })
    assert.equal(leave.status, 200)
  })

  it('8. Redeems reward and purchases/equips avatar while separating spendable vs lifetime XP', async () => {
    // Redeem Streak Freeze Pass (Demo) = 180 XP (480 -> 300 spendable, 480 lifetime)
    const redeem = await apiJson<{ xpDeducted: number; balance: { spendableXp: number; lifetimeXp: number } }>(
      '/rewards/rew-streak-shield/redeem',
      { method: 'POST', cookie: acctA.cookie },
    )
    assert.equal(redeem.status, 201)
    assert.equal(redeem.json.data.xpDeducted, 180)
    assert.equal(redeem.json.data.balance.spendableXp, 300)
    assert.equal(redeem.json.data.balance.lifetimeXp, lifetimeAfterQuests)

    // Duplicate redemption rejected
    const dupRedeem = await apiJson('/rewards/rew-streak-shield/redeem', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(dupRedeem.status, 409)

    // Ineligible reward rejected (Systems Architect requires Level 5)
    const ineligible = await apiJson('/rewards/rew-title-architect/redeem', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(ineligible.status, 409)

    // Purchase Signal Pulse avatar = 150 XP (300 -> 150 spendable, 480 lifetime)
    const buyAvatar = await apiJson<{ balance: { spendableXp: number; lifetimeXp: number } }>(
      '/avatars/signal-pulse/purchase',
      { method: 'POST', cookie: acctA.cookie },
    )
    assert.equal(buyAvatar.status, 201)
    assert.equal(buyAvatar.json.data.balance.spendableXp, 150)
    assert.equal(buyAvatar.json.data.balance.lifetimeXp, lifetimeAfterQuests)

    // Duplicate avatar purchase rejected
    const dupBuy = await apiJson('/avatars/signal-pulse/purchase', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(dupBuy.status, 409)

    // Cannot equip unowned avatar
    const unownedEquip = await apiJson('/avatars/nebula-crown/select', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(unownedEquip.status, 403)

    // Equip owned starter avatar prism-node
    const equip = await apiJson('/avatars/prism-node/select', {
      method: 'POST',
      cookie: acctA.cookie,
    })
    assert.equal(equip.status, 200)

    const [pRows] = await pool.query<RowDataPacket[]>(
      'SELECT selected_avatar_id FROM user_profiles WHERE user_id = ?',
      [acctA.id],
    )
    assert.equal(pRows[0].selected_avatar_id, 'prism-node')
    spendableAfterQuests = 150
  })

  it('9. Verifies live leaderboard and Skill Passport directly from MySQL', async () => {
    const lb = await apiJson<{ leaderboard: { id: number; lifetime_xp: number }[] }>(
      '/xp/leaderboard?mode=global',
      { cookie: acctA.cookie },
    )
    assert.equal(lb.status, 200)
    const rowA = lb.json.data.leaderboard.find((u) => Number(u.id) === acctA.id)
    assert.ok(rowA, 'Account A must appear on global leaderboard')
    assert.equal(Number(rowA.lifetime_xp), lifetimeAfterQuests)

    const passport = await apiJson<{ skills: { subject_id: string; topic_id: string; completed_levels: number; earned_stars: number }[] }>(
      '/progress/passport',
      { cookie: acctA.cookie },
    )
    assert.equal(passport.status, 200)
    const arraysSkill = passport.json.data.skills.find(
      (s) => s.subject_id === 'dsa' && s.topic_id === 'arrays',
    )
    assert.ok(arraysSkill)
    assert.equal(Number(arraysSkill.completed_levels), 2)
    assert.equal(Number(arraysSkill.earned_stars), 6)
  })

  it('10. Persists all state accurately across logout and fresh login', async () => {
    await apiJson('/auth/logout', { method: 'POST', cookie: acctA.cookie })
    const loginAgain = await apiJson('/auth/login', {
      method: 'POST',
      body: { email: acctA.email, password: TEST_PASS },
    })
    assert.equal(loginAgain.status, 200)
    acctA.cookie = loginAgain.rawCookie

    const boot = await apiJson<{
      user: { spendable_xp: number; lifetime_xp: number; selected_avatar_id: string }
      levelProgress: unknown[]
      ownedAvatarIds: string[]
      rewardRedemptions: unknown[]
      doubts: { id: number }[]
    }>('/bootstrap', { cookie: acctA.cookie })

    assert.equal(boot.status, 200)
    assert.equal(Number(boot.json.data.user.spendable_xp), spendableAfterQuests)
    assert.equal(Number(boot.json.data.user.lifetime_xp), lifetimeAfterQuests)
    assert.equal(boot.json.data.user.selected_avatar_id, 'prism-node')
    assert.equal(boot.json.data.levelProgress.length, 2)
    assert.ok(boot.json.data.ownedAvatarIds.includes('signal-pulse'))
    assert.equal(boot.json.data.rewardRedemptions.length, 1)
    assert.ok(boot.json.data.doubts.some((d) => Number(d.id) === createdDoubtId))
  })

  it('11. Enforces strict account isolation between Account A and Account B', async () => {
    const bootB = await apiJson<{
      user: { id: number; spendable_xp: number; selected_avatar_id: string }
      levelProgress: unknown[]
      rewardRedemptions: unknown[]
      ownedAvatarIds: string[]
    }>('/bootstrap', { cookie: acctB.cookie })

    assert.equal(bootB.status, 200)
    assert.equal(Number(bootB.json.data.user.id), acctB.id)
    assert.equal(Number(bootB.json.data.user.spendable_xp), 25) // only peer answer XP
    assert.equal(bootB.json.data.user.selected_avatar_id, 'orbit-spark')
    assert.equal(bootB.json.data.levelProgress.length, 0)
    assert.equal(bootB.json.data.rewardRedemptions.length, 0)
    assert.equal(bootB.json.data.ownedAvatarIds.includes('signal-pulse'), false)

    // excludeMine excludes Account B's own items (none posted) while showing Account A's public doubt
    const feedA = await apiJson<{ doubts: { id: number }[] }>(
      '/doubts?excludeMine=true',
      { cookie: acctA.cookie },
    )
    assert.equal(feedA.status, 200)
    assert.equal(
      feedA.json.data.doubts.some((d) => Number(d.id) === createdDoubtId),
      false,
      'excludeMine must never return Account A own doubt to Account A',
    )
  })

  it('12. Protects against concurrent duplicate claims and rolls back failed DB transactions', async () => {
    // 3 simultaneous parallel claims for daily-attempt-quiz (+50 XP) -> strictly ONE succeeds!
    const concurrent = await Promise.all([
      apiJson('/quests/daily-attempt-quiz/claim', { method: 'POST', cookie: acctA.cookie }),
      apiJson('/quests/daily-attempt-quiz/claim', { method: 'POST', cookie: acctA.cookie }),
      apiJson('/quests/daily-attempt-quiz/claim', { method: 'POST', cookie: acctA.cookie }),
    ])
    const successes = concurrent.filter((r) => r.status === 200)
    assert.equal(successes.length, 1, `Expected exactly 1 success, got ${successes.length}: ${concurrent.map((c) => c.status).join(',')}`)

    const [txRows] = await pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS cnt FROM xp_transactions WHERE user_id = ? AND reference_id LIKE 'daily-attempt-quiz:%'",
      [acctA.id],
    )
    assert.equal(Number(txRows[0].cnt), 1, 'xp_transactions must contain strictly 1 row')

    // Transaction rollback check: throw midway and confirm NO orphan activity row persists
    const rollbackMarker = `ROLLBACK_MARKER_${TS}`
    await assert.rejects(
      withTransaction(async (conn) => {
        await conn.query(
          'INSERT INTO activity_logs (user_id, kind, title, detail) VALUES (?, ?, ?, ?)',
          [acctA.id, 'profile', rollbackMarker, 'should roll back'],
        )
        throw new Error('Forced rollback test error')
      }),
    )

    const [rbRows] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) AS cnt FROM activity_logs WHERE title = ?',
      [rollbackMarker],
    )
    assert.equal(Number(rbRows[0].cnt), 0, 'Rolled-back transaction must leave zero orphan rows')
  })
})
