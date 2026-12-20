import type { EntertainmentVideo } from '@/types/app'

/**
 * Curated Student Tribe break slots.
 * IMPORTANT: No fabricated YouTube URLs are included.
 * Set `youtubeEmbedUrl` to verified Student Tribe YouTube embed URLs
 * (e.g. "https://www.youtube.com/embed/<VERIFIED_ID>") when integrating real links.
 */
export const ENTERTAINMENT_VIDEOS: EntertainmentVideo[] = [
  {
    id: 'st-slot-1',
    title: 'Student Tribe Spotlight — Placeholder Slot 01',
    description:
      'Reserved slot for an official Student Tribe engineering campus story or rapid creator challenge.',
    category: 'Campus Life',
    durationLabel: '3:45',
    accent: 'primary',
    isPlaceholder: true,
    youtubeEmbedUrl: null,
    placeholderNote: 'Connect a verified Student Tribe YouTube embed URL in src/data/entertainmentData.ts.',
  },
  {
    id: 'st-slot-2',
    title: 'Builder Talk: Projects That Stand Out — Placeholder Slot 02',
    description:
      'Reserved slot for a short developer storytelling clip or student project breakdown.',
    category: 'Tech Stories',
    durationLabel: '4:20',
    accent: 'secondary',
    isPlaceholder: true,
    youtubeEmbedUrl: null,
    placeholderNote: 'Connect a verified Student Tribe YouTube embed URL in src/data/entertainmentData.ts.',
  },
  {
    id: 'st-slot-3',
    title: 'Placement Prep Myth-Busters — Placeholder Slot 03',
    description:
      'Reserved slot for candid placement and internship insights tailored to engineering students.',
    category: 'Career & Prep',
    durationLabel: '5:10',
    accent: 'amber',
    isPlaceholder: true,
    youtubeEmbedUrl: null,
    placeholderNote: 'Connect a verified Student Tribe YouTube embed URL in src/data/entertainmentData.ts.',
  },
  {
    id: 'st-slot-4',
    title: 'Hostel & Hackathon Moments — Placeholder Slot 04',
    description:
      'Reserved slot for light-hearted hackathon recaps, team laughs, and quick recharge clips.',
    category: 'Quick Breaks',
    durationLabel: '2:55',
    accent: 'coral',
    isPlaceholder: true,
    youtubeEmbedUrl: null,
    placeholderNote: 'Connect a verified Student Tribe YouTube embed URL in src/data/entertainmentData.ts.',
  },
  {
    id: 'st-slot-5',
    title: 'Inside Modern Systems — Placeholder Slot 05',
    description:
      'Reserved slot for visual mini-explainers showing how everyday engineering products scale.',
    category: 'Tech Stories',
    durationLabel: '4:50',
    accent: 'mint',
    isPlaceholder: true,
    youtubeEmbedUrl: null,
    placeholderNote: 'Connect a verified Student Tribe YouTube embed URL in src/data/entertainmentData.ts.',
  },
  {
    id: 'st-slot-6',
    title: '5-Minute Desk Reset & Trivia — Placeholder Slot 06',
    description:
      'Reserved slot for fun rapid-fire campus trivia and quick energy resets between study blocks.',
    category: 'Quick Breaks',
    durationLabel: '3:15',
    accent: 'secondary',
    isPlaceholder: true,
    youtubeEmbedUrl: null,
    placeholderNote: 'Connect a verified Student Tribe YouTube embed URL in src/data/entertainmentData.ts.',
  },
]
