# st. QUEST — Backend API Foundation

Node.js + Express 5 + TypeScript + MySQL (`mysql2/promise`) REST API with bcrypt password hashing, JWT authentication via HTTP-only cookies, Zod validation, centralized error handling, and transactional server-authoritative XP ledgers.

## Structure

```text
backend/
├── database/
│   ├── schema.sql      # Normalized MySQL 8 schema (31 tables, PKs, FKs, UNIQUE constraints)
│   └── seed.sql        # Subjects, topics, levels, questions, quests, avatars, demo rewards, local demo account
├── src/
│   ├── config/         # env.ts, db.ts (pool + withTransaction)
│   ├── controllers/    # auth, profile, arena, xp, quest, doubt, squad, reward, avatar, passport, activity
│   ├── middleware/     # auth.ts (HTTP-only JWT), errorHandler.ts
│   ├── models/         # types.ts
│   ├── routes/         # index.ts + domain route files
│   ├── services/       # xpService.ts (transactional FOR UPDATE ledger), mockExplanation.ts
│   ├── utils/          # apiResponse, appError, jwt, password, dates, hashDemo
│   ├── app.ts
│   └── server.ts
├── tests/
│   └── api.test.ts     # Contract, auth, validation, bcrypt, JWT, and health tests
├── .env.example
├── package.json
└── tsconfig.json
```

## Local Setup

1. Install dependencies:
   ```powershell
   cd "C:\Users\HP\Desktop\st-quest\backend"
   npm install
   ```

2. Create `.env` from `.env.example` and enter your local MySQL password & a strong `JWT_SECRET`:
   ```powershell
   copy .env.example .env
   ```

3. Initialize MySQL schema and seed data:
   ```powershell
   mysql -u root -p < database\schema.sql
   mysql -u root -p st_quest < database\seed.sql
   ```
   (Windows note: if `mysql` is not in `PATH`, use `"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"`.)

4. Generate and update the demo account bcrypt hash (only for local testing):
   - Email: `demo@stquest.local`
   - Password: `DemoQuest@2026`
   ```powershell
   npm run hash:demo
   ```
   Replace `__REPLACE_WITH_BCRYPT_HASH__` in `database/seed.sql` (or update the row directly in MySQL).

5. Run development server:
   ```powershell
   npm run dev
   ```

6. Build & run tests:
   ```powershell
   npm run build
   npm test
   ```

## Main Endpoints (`/api/v1`)

| Group | Method & Path | Auth |
| --- | --- | --- |
| Health | `GET /health` | Public |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Mixed |
| Profile | `GET /profile`, `PATCH /profile` | Required |
| Arena | `GET /arena/subjects`, `GET /arena/subjects/:subjectId/topics`, `GET /arena/subjects/:subjectId/topics/:topicId/levels`, `GET /arena/levels/:levelId`, `POST /arena/levels/:levelId/attempt` | Submit required |
| XP & Leaderboard | `GET /xp/balance`, `GET /xp/transactions`, `GET /xp/leaderboard` | Balance/tx required |
| Quests | `GET /quests`, `POST /quests/:questId/reveal`, `POST /quests/:questId/claim` | Required |
| Doubts & Community | `GET /doubts`, `POST /doubts`, `POST /doubts/:doubtId/answers`, `POST /doubts/:doubtId/follow-ups`, `POST /doubts/answers/:answerId/helpful`, `POST /doubts/answers/:answerId/save` | Mutations required |
| Squads | `GET /squads`, `POST /squads`, `POST /squads/:squadId/join`, `POST /squads/:squadId/leave`, `PATCH /squads/:squadId/goal`, `POST /squads/:squadId/messages` | Mutations required |
| Rewards | `GET /rewards`, `GET /rewards/redemptions`, `POST /rewards/:rewardId/redeem` | Redeem required |
| Avatars | `GET /avatars`, `POST /avatars/:avatarId/purchase`, `POST /avatars/:avatarId/select` | Mutations required |
| Progress | `GET /progress/passport`, `GET /progress/activity` | Required |
