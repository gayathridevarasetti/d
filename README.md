# st. QUEST

**Learn together. Solve differently. Grow every day.**

A gamified, community-driven student learning platform that makes learning, quizzes, collaboration, and rewards part of everyday student life.

## Features

- **Discover:** Personalized learning feed, trending doubts, and progress overview.
- **Learning Arena:** Subject-wise learning paths, topic levels, quizzes, explanations, and XP.
- **Ask & Explore:** Ask questions, share explanations, and learn through peer discussions.
- **Daily Quests:** Complete daily and weekly learning challenges.
- **Study Squads:** Create or join study groups, set goals, and collaborate.
- **Compete:** Compare progress through leaderboards.
- **Rewards & Avatars:** Earn XP and unlock profile customizations.
- **Skill Passport:** Track learning progress and achievements.
- **Entertainment Unlock:** Unlock entertainment access after active learning time.

## Tech Stack

**Frontend**
- React
- TypeScript
- Vite
- Tailwind CSS

**Backend**
- Node.js
- Express
- TypeScript
- MySQL 8
- JWT authentication with HTTP-only cookies
- bcrypt password hashing
- Zod validation

## Project Structure

```text
st-quest/
├── backend/
│   ├── database/
│   │   ├── schema.sql
│   │   ├── seed.sql
│   │   └── curriculum/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── services/
│   │   └── utils/
│   └── tests/
├── public/
├── src/
│   ├── components/
│   ├── config/
│   ├── context/
│   ├── data/
│   ├── lib/
│   ├── pages/
│   └── types/
├── package.json
└── README.md
```

## Prerequisites

- Node.js
- MySQL 8
- npm

## Setup

### 1. Clone the repository

```bash
git clone https://github.com/gayathridevarasetti/d.git
cd d
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Configure the backend

```bash
cd backend
npm install
```

Create `backend/.env` using `backend/.env.example` as a reference. Configure your local MySQL credentials and the required application secrets.

### 4. Create and seed the database

Create a MySQL database named `st_quest`, then import:

- `backend/database/schema.sql`
- `backend/database/seed.sql`

Follow any additional instructions in `backend/README.md`.

### 5. Start the backend

```bash
cd backend
npm run dev
```

### 6. Start the frontend

Open another terminal:

```bash
cd st-quest
npm run dev
```

Open the local Vite URL displayed in your terminal, usually `http://localhost:5173`.

## Testing and Build

Frontend:

```bash
npm run build
```

Backend:

```bash
cd backend
npm run build
npm test
```

## Security

- Environment files and secrets must never be committed.
- Authentication uses HTTP-only cookies.
- Passwords are hashed before storage.
- Server-side validation and authorization protect API operations.

## Project

**st. QUEST — CHALLENGE 05**

Making everyday learning more engaging through gamification, collaboration, and rewards.