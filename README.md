# st. QUEST — Step 1: Frontend Foundation & Design System

**Tagline:** Learn together. Solve differently. Grow every day.  
**Challenge:** CHALLENGE 05 — *st. QUEST — Make Learning, Quizzes and Rewards Part of Everyday Student Life*

## Step 1 Scope

This repository currently contains **Step 1 only**:
- Vite + React + TypeScript + Tailwind CSS v4 frontend architecture
- Dark, futuristic, restrained visual design system tokens (`src/index.css`)
- Modular reusable UI component library (`src/components/ui/`)
- Responsive application shell with collapsible desktop sidebar, mobile slide-over drawer, and quick-jump top bar (`src/components/layout/`)
- Routing foundation wired for all 10 future sections (`src/config/navigation.ts`)
- Interactive Design System Preview page (`src/pages/DesignSystemPreviewPage.tsx`)

No backend integrations, authentication, quizzes, leaderboards, or fake user data are included. Sample XP, streak, and badge values in the preview page are explicitly illustrative UI tokens.

## Folder Structure

```text
st-quest/
├── index.html
├── public/favicon.svg
└── src/
    ├── index.css                  # Design tokens (@theme), typography, utilities
    ├── main.tsx
    ├── App.tsx                    # Router & MotionConfig setup
    ├── types/navigation.ts
    ├── config/navigation.ts       # 10 planned sections & metadata
    ├── lib/utils.ts               # cn(), formatNumber(), clampPercent()
    ├── components/
    │   ├── ui/                    # Reusable design-system primitives
    │   └── layout/                # AppShell, Sidebar, TopBar
    └── pages/
        ├── DesignSystemPreviewPage.tsx
        └── SectionPlaceholderPage.tsx
```

## Run Locally

```bash
cd "C:\Users\HP\Desktop\st-quest"
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
