import type { AvatarItem } from '@/types/app'

export const AVATAR_CATALOG: AvatarItem[] = [
  {
    id: 'orbit-spark',
    name: 'Orbit Spark',
    tagline: 'Clean starter crest for curious minds.',
    rarity: 'Starter',
    priceXp: 0,
    tone: 'primary',
  },
  {
    id: 'prism-node',
    name: 'Prism Node',
    tagline: 'Balanced geometry for structured thinkers.',
    rarity: 'Starter',
    priceXp: 0,
    tone: 'secondary',
  },
  {
    id: 'signal-pulse',
    name: 'Signal Pulse',
    tagline: 'Sharp frequency lines for rapid solvers.',
    rarity: 'Rare',
    priceXp: 150,
    tone: 'secondary',
  },
  {
    id: 'circuit-bloom',
    name: 'Circuit Bloom',
    tagline: 'Precision trace emblem inspired by silicon wafers.',
    rarity: 'Rare',
    priceXp: 200,
    tone: 'mint',
  },
  {
    id: 'ember-hex',
    name: 'Ember Hex',
    tagline: 'Warm hexagonal sigil celebrating daily streaks.',
    rarity: 'Rare',
    priceXp: 260,
    tone: 'amber',
  },
  {
    id: 'vector-wing',
    name: 'Vector Wing',
    tagline: 'Minimal directional crest built for momentum.',
    rarity: 'Epic',
    priceXp: 400,
    tone: 'primary',
  },
  {
    id: 'coral-delta',
    name: 'Coral Delta',
    tagline: 'High-contrast triangle motif for bold problem solvers.',
    rarity: 'Epic',
    priceXp: 480,
    tone: 'coral',
  },
  {
    id: 'chrono-ring',
    name: 'Chrono Ring',
    tagline: 'Five-minute mastery ring in violet and cyan.',
    rarity: 'Epic',
    priceXp: 560,
    tone: 'secondary',
  },
  {
    id: 'apex-lattice',
    name: 'Apex Lattice',
    tagline: 'Interlocking cube matrix reserved for systems builders.',
    rarity: 'Legendary',
    priceXp: 900,
    tone: 'amber',
  },
  {
    id: 'nebula-crown',
    name: 'Nebula Crest',
    tagline: 'Signature prism emblem for dedicated quest explorers.',
    rarity: 'Legendary',
    priceXp: 1450,
    tone: 'primary',
  },
]

export function getAvatarById(id?: string): AvatarItem | undefined {
  if (!id) return undefined
  return AVATAR_CATALOG.find((item) => item.id === id)
}

/**
 * Renders sleek geometric SVG artwork for unlockable st. QUEST avatars.
 */
export function renderAvatarEmblem(avatarId: string) {
  switch (avatarId) {
    case 'orbit-spark':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#141933" />
          <circle cx="32" cy="32" r="18" stroke="#7C6CF6" strokeWidth="2.5" strokeOpacity="0.65" />
          <ellipse cx="32" cy="32" rx="22" ry="9" transform="rotate(-24 32 32)" stroke="#22D3EE" strokeWidth="2" />
          <circle cx="32" cy="32" r="6" fill="#7C6CF6" />
          <circle cx="48" cy="24" r="3" fill="#22D3EE" />
        </svg>
      )
    case 'prism-node':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#0E1B2B" />
          <path d="M32 12L51 44H13L32 12Z" fill="#22D3EE" fillOpacity="0.16" stroke="#22D3EE" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 22L42 40H22L32 22Z" fill="#7C6CF6" fillOpacity="0.45" />
          <circle cx="32" cy="34" r="3.5" fill="#F1F5F9" />
        </svg>
      )
    case 'signal-pulse':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#0C1E2E" />
          <circle cx="32" cy="32" r="22" stroke="#22D3EE" strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M12 34H22L27 20L34 45L40 28L44 34H52" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="27" cy="20" r="2.5" fill="#F1F5F9" />
        </svg>
      )
    case 'circuit-bloom':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#0D2120" />
          <rect x="20" y="20" width="24" height="24" rx="6" fill="#34D399" fillOpacity="0.18" stroke="#34D399" strokeWidth="2.2" />
          <path d="M32 10V20M32 44V54M10 32H20M44 32H54M17 17L23 23M41 41L47 47M47 17L41 23M23 41L17 47" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="32" r="5" fill="#34D399" />
        </svg>
      )
    case 'ember-hex':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#231911" />
          <path d="M32 11L50 21.5V42.5L32 53L14 42.5V21.5L32 11Z" fill="#F5B74C" fillOpacity="0.16" stroke="#F5B74C" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 20L39 30L32 44L25 30L32 20Z" fill="#F5B74C" fillOpacity="0.82" />
          <circle cx="32" cy="32" r="3" fill="#231911" />
        </svg>
      )
    case 'vector-wing':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#171432" />
          <path d="M12 44L32 16L52 44L32 35L12 44Z" fill="#7C6CF6" fillOpacity="0.28" stroke="#A79BFF" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M22 44L32 27L42 44L32 39L22 44Z" fill="#22D3EE" fillOpacity="0.8" />
        </svg>
      )
    case 'coral-delta':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#25131B" />
          <path d="M15 20H49L32 50L15 20Z" fill="#F87171" fillOpacity="0.18" stroke="#F87171" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M24 25H40L32 40L24 25Z" fill="#F5B74C" fillOpacity="0.72" />
          <circle cx="32" cy="20" r="3.5" fill="#F1F5F9" />
        </svg>
      )
    case 'chrono-ring':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#0F172D" />
          <circle cx="32" cy="32" r="20" stroke="#7C6CF6" strokeWidth="3" strokeDasharray="78 48" strokeLinecap="round" />
          <circle cx="32" cy="32" r="13" stroke="#22D3EE" strokeWidth="2.2" strokeDasharray="46 36" strokeLinecap="round" />
          <path d="M32 23V32L38 36" stroke="#F1F5F9" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'apex-lattice':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#1F1912" />
          <path d="M32 10L51 21V43L32 54L13 43V21L32 10Z" stroke="#F5B74C" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M32 10V32M32 32L51 21M32 32L13 21M32 32V54M32 32L51 43M32 32L13 43" stroke="#F5B74C" strokeOpacity="0.55" strokeWidth="1.6" />
          <path d="M32 22L41 27.2V37.6L32 42.8L23 37.6V27.2L32 22Z" fill="#F5B74C" fillOpacity="0.88" />
        </svg>
      )
    case 'nebula-crown':
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#171230" />
          <circle cx="32" cy="32" r="22" fill="#7C6CF6" fillOpacity="0.16" />
          <path d="M14 40L19 22L28 31L32 16L36 31L45 22L50 40H14Z" fill="#7C6CF6" stroke="#22D3EE" strokeWidth="2" strokeLinejoin="round" />
          <rect x="16" y="43" width="32" height="5" rx="2.5" fill="#F5B74C" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 64 64" className="h-full w-full" fill="none" aria-hidden="true">
          <rect width="64" height="64" fill="#141933" />
          <circle cx="32" cy="32" r="14" stroke="#7C6CF6" strokeWidth="3" />
        </svg>
      )
  }
}
