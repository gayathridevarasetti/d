import type { SquadInvitation, StudySquad } from '@/types/app'

const agoIso = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString()

/**
 * Sample Study Squads using clearly labelled demo accounts only.
 * These are not real registered users.
 */
export const INITIAL_SQUADS: StudySquad[] = [
  {
    id: 'squad-midnight-arrays',
    name: 'Midnight Complexity Crew',
    description:
      'Focused DSA & OS circle aiming for one five-minute problem breakdown every evening before dinner.',
    avatarId: 'vector-wing',
    tone: 'primary',
    subjectIds: ['dsa', 'os'],
    weeklyGoalXp: 1600,
    isJoined: true,
    createdAt: agoIso(8640),
    members: [
      {
        id: 'demo-ananya',
        name: 'Ananya Rao',
        handle: '@ananya_r',
        college: 'VIT Vellore',
        role: 'Leader',
        avatarId: 'apex-lattice',
        tone: 'amber',
        weeklyXpContribution: 540,
        isDemoAccount: true,
      },
      {
        id: 'demo-devansh',
        name: 'Devansh Kulkarni',
        handle: '@devansh_k',
        college: 'VIT Vellore',
        role: 'Member',
        avatarId: 'vector-wing',
        tone: 'primary',
        weeklyXpContribution: 380,
        isDemoAccount: true,
      },
    ],
    messages: [
      {
        id: 'smsg-1',
        authorName: 'Ananya Rao',
        authorAvatarId: 'apex-lattice',
        authorTone: 'amber',
        text: 'Welcome back everyone! Let’s wrap Arrays Two Pointers & Prefix Sums before Sunday.',
        kind: 'chat',
        createdAt: agoIso(185),
      },
      {
        id: 'smsg-2',
        authorName: 'Devansh Kulkarni',
        authorAvatarId: 'vector-wing',
        authorTone: 'primary',
        text: 'Cleared 2 OS process scheduling modules today — pushed team XP past halfway!',
        kind: 'milestone',
        createdAt: agoIso(65),
      },
    ],
  },
  {
    id: 'squad-schema-guild',
    name: 'Schema & Systems Guild',
    description:
      'Deep dives into relational design, indexing, BCNF anomalies, and clean backend API fundamentals.',
    avatarId: 'circuit-bloom',
    tone: 'secondary',
    subjectIds: ['dbms', 'cn'],
    weeklyGoalXp: 1200,
    isJoined: false,
    createdAt: agoIso(14400),
    members: [
      {
        id: 'demo-sid',
        name: 'Siddharth Rao',
        handle: '@sid_rao',
        college: 'IIIT Bangalore',
        role: 'Leader',
        avatarId: 'ember-hex',
        tone: 'amber',
        weeklyXpContribution: 410,
        isDemoAccount: true,
      },
      {
        id: 'demo-nisha',
        name: 'Nisha Verma',
        handle: '@nisha_v',
        college: 'DTU Delhi',
        role: 'Member',
        avatarId: 'circuit-bloom',
        tone: 'mint',
        weeklyXpContribution: 360,
        isDemoAccount: true,
      },
    ],
    messages: [
      {
        id: 'smsg-3',
        authorName: 'Siddharth Rao',
        authorAvatarId: 'ember-hex',
        authorTone: 'amber',
        text: 'Drop your favourite 3NF vs BCNF counterexample here this week.',
        kind: 'chat',
        createdAt: agoIso(310),
      },
    ],
  },
  {
    id: 'squad-neural-notes',
    name: 'Applied Maths & ML Circle',
    description:
      'Visual probability, linear algebra intuition, and bite-sized neural network fundamentals without heavy jargon.',
    avatarId: 'chrono-ring',
    tone: 'mint',
    subjectIds: ['maths', 'aiml'],
    weeklyGoalXp: 1400,
    isJoined: false,
    createdAt: agoIso(10080),
    members: [
      {
        id: 'demo-elena',
        name: 'Elena Chen',
        handle: '@elena_c',
        college: 'BITS Pilani',
        role: 'Leader',
        avatarId: 'chrono-ring',
        tone: 'secondary',
        weeklyXpContribution: 610,
        isDemoAccount: true,
      },
      {
        id: 'demo-mira',
        name: 'Mira Patel',
        handle: '@mira_p',
        college: 'NIT Trichy',
        role: 'Member',
        avatarId: 'coral-delta',
        tone: 'coral',
        weeklyXpContribution: 290,
        isDemoAccount: true,
      },
    ],
    messages: [
      {
        id: 'smsg-4',
        authorName: 'Elena Chen',
        authorAvatarId: 'chrono-ring',
        authorTone: 'secondary',
        text: 'Bayes intuition cards are live in our revision plan this week.',
        kind: 'chat',
        createdAt: agoIso(440),
      },
    ],
  },
]

export const INITIAL_SQUAD_INVITATIONS: SquadInvitation[] = [
  {
    id: 'inv-1',
    squadId: 'squad-schema-guild',
    squadName: 'Schema & Systems Guild',
    description: 'Join our DBMS & Computer Networks study sprint with 2 active demo members.',
    subjectIds: ['dbms', 'cn'],
    invitedBy: 'Siddharth Rao (Demo)',
    avatarId: 'circuit-bloom',
    tone: 'secondary',
    memberCount: 2,
    status: 'pending',
    createdAt: agoIso(95),
  },
]
