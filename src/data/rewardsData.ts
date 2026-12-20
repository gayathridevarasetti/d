import type { RewardItem } from '@/types/app'

/**
 * XP-based Reward Catalogue.
 * All external/partner-style items are strictly labelled as Demo Rewards.
 * No real payments, subscriptions, or external deliveries are claimed.
 */
export const REWARD_CATALOG: RewardItem[] = [
  {
    id: 'rew-streak-shield',
    title: 'Streak Freeze Pass (Demo)',
    description:
      'Protects one missed study day inside the local prototype streak tracker.',
    category: 'Learning Boosts',
    costXp: 180,
    tone: 'amber',
    iconName: 'Shield',
    isDemoReward: true,
    demoNote: 'Local prototype perk — no external fulfillment.',
  },
  {
    id: 'rew-title-debugger',
    title: 'Title: Pattern Seeker',
    description:
      'Unlock an exclusive display title recognizing consistent DSA and core CS progress.',
    category: 'Titles & Emblems',
    costXp: 240,
    tone: 'primary',
    iconName: 'Award',
    minLevel: 2,
    isDemoReward: true,
    demoNote: 'Digital profile cosmetic stored locally.',
  },
  {
    id: 'rew-theme-accent',
    title: 'Aurora Ring Frame',
    description:
      'Cosmetic violet-cyan showcase ring badge unlocked inside your Rewards inventory.',
    category: 'Profile Perks',
    costXp: 320,
    tone: 'secondary',
    iconName: 'Sparkles',
    minLevel: 3,
    isDemoReward: true,
    demoNote: 'Digital profile cosmetic stored locally.',
  },
  {
    id: 'rew-cheat-sheet-pack',
    title: 'Core CS Revision Blueprint',
    description:
      'Unlocks a demo digital voucher representing a printable DSA, OS, and DBMS quick-reference pack.',
    category: 'Learning Boosts',
    costXp: 400,
    tone: 'mint',
    iconName: 'BookOpen',
    minStreak: 5,
    isDemoReward: true,
    demoNote: 'Demo reward — downloadable PDF partner link not connected.',
  },
  {
    id: 'rew-campus-coffee',
    title: 'Campus Café Voucher (Demo)',
    description:
      'Illustrative placeholder showing how college partner perks appear once external sponsors connect.',
    category: 'Campus Demo',
    costXp: 750,
    tone: 'coral',
    iconName: 'Coffee',
    minLevel: 4,
    isDemoReward: true,
    demoNote: 'Demo placeholder only — no real voucher or prize is issued.',
  },
  {
    id: 'rew-title-architect',
    title: 'Title: Systems Architect',
    description:
      'High-tier emblem awarded to dedicated learners pushing deep across engineering worlds.',
    category: 'Titles & Emblems',
    costXp: 950,
    tone: 'amber',
    iconName: 'Crown',
    minLevel: 5,
    minStreak: 7,
    isDemoReward: true,
    demoNote: 'Digital profile title stored locally.',
  },
]
