import type { DoubtItem, InstantExplanation } from '@/types/app'

const ago = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString()

/**
 * Generates a structured frontend-demonstration instant explanation.
 * Clearly labelled as a local demo mock — no real AI backend is connected.
 */
export function buildMockInstantExplanation(
  questionText: string,
  subjectName: string,
  topicName: string,
): InstantExplanation {
  const lower = questionText.toLowerCase()

  if (lower.includes('time complexity') || lower.includes('big o') || lower.includes('o(')) {
    return {
      summary: `When analyzing complexity in ${topicName}, focus on how the number of basic operations grows as input size n doubles — not exact CPU milliseconds.`,
      keyTakeaways: [
        'Count loop nesting and how quickly loop indices advance (e.g. i++ vs i *= 2).',
        'Separate worst-case bounds from average-case behavior when hashing or partitioning.',
        'Ignore constant multipliers and lower-order terms once n becomes large.',
      ],
      exampleTip: 'Try plugging n = 8 and n = 16 into your logic and compare step counts side by side.',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    }
  }

  if (lower.includes('edge case') || lower.includes('boundary') || lower.includes('empty') || lower.includes('overflow')) {
    return {
      summary: `Most subtle bugs in ${topicName} come from boundaries: empty inputs, single-element inputs, duplicate values, or index math reaching one step past the end.`,
      keyTakeaways: [
        'Trace your logic manually for size 0, size 1, and size 2 before optimizing.',
        'Check integer overflow in midpoint math: prefer left + (right - left) / 2.',
        'Verify whether your pointers or indices represent inclusive or exclusive bounds.',
      ],
      exampleTip: 'Write down your loop invariant in one sentence before stepping through the first iteration.',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    }
  }

  if (lower.includes('space') || lower.includes('in-place') || lower.includes('memory')) {
    return {
      summary: `In ${subjectName} (${topicName}), auxiliary space measures extra memory allocated beyond the input itself — including recursion call frames.`,
      keyTakeaways: [
        'Two-pointer swaps typically reduce O(n) extra array buffers down to O(1).',
        'Watch out for hidden allocations like slicing arrays or building strings in loops.',
        'If speed and clarity matter more than RAM, memoization trades space for time.',
      ],
      exampleTip: 'Ask: "If the input doubles in size, do I allocate twice as many extra variables?"',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    }
  }

  return {
    summary: `Good question about ${topicName} (${subjectName}). Break the problem into a small concrete example first, identify the invariant that stays true at every step, and then generalize the pattern.`,
    keyTakeaways: [
      'Start with a brute-force intuition so you understand the exact bottleneck.',
      'Sketch states for a 4-element or 5-element example to spot repeated work.',
      'Compare how alternative peer approaches handle readability vs efficiency.',
    ],
    exampleTip: 'Post follow-ups below or review community responses to see different ways students solve this.',
    sourceLabel: 'Instant Preview Explanation (Demo Mock)',
  }
}

export function buildMockFollowUpReply(
  followUpText: string,
  topicName: string,
): string {
  const lower = followUpText.toLowerCase()
  if (lower.includes('example') || lower.includes('trace')) {
    return `[Demo Mock Follow-up] For ${topicName}, trace [2, 5, 7, 11] step by step: write down index/state values before each update, then verify the exit condition fires right when pointers cross or meet.`
  }
  if (lower.includes('difference') || lower.includes('vs') || lower.includes('better')) {
    return `[Demo Mock Follow-up] Neither approach is universally better in ${topicName}. Pick the O(1) extra-space method when memory is tight, and the hash/auxiliary structure when lookup clarity or speed wins.`
  }
  return `[Demo Mock Follow-up] Think of that part of ${topicName} as a trade-off between work done per step and total passes required. Test it against one normal input and one tricky boundary input to lock in the intuition.`
}

export const INITIAL_DOUBTS: DoubtItem[] = [
  {
    id: 'doubt-101',
    title: 'Why does mid = left + (right - left) / 2 matter in Binary Search?',
    description:
      'Mathematically it equals (left + right) / 2. Why do textbooks always insist on rewriting it?',
    subjectId: 'dsa',
    subjectName: 'DSA',
    topicId: 'arrays',
    topicName: 'Arrays',
    levelTitle: 'Index Math & Bounds',
    authorName: 'Rohan Mehta',
    authorHandle: '@rohan_m',
    authorCollege: 'VIT Vellore',
    authorAvatarId: 'signal-pulse',
    authorTone: 'secondary',
    isCurrentUser: false,
    createdAt: ago(42),
    tags: ['binary-search', 'overflow', 'bounds'],
    trendingScore: 94,
    instantExplanation: {
      summary:
        'In fixed-width 32-bit signed integers, left + right can exceed 2,147,483,647 and wrap around into a negative number before dividing by 2.',
      keyTakeaways: [
        'Subtracting first keeps (right - left) within the safe non-negative range.',
        'Adding left afterward lands strictly between left and right.',
        'In languages with arbitrary-precision integers (like Python) overflow does not occur, though the pattern remains good habit.',
      ],
      exampleTip: 'Try left = 1.5e9 and right = 2.0e9 mentally in 32-bit int: left + right overflows immediately.',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    },
    followUps: [],
    answers: [
      {
        id: 'ans-101-1',
        authorName: 'Ananya Rao',
        authorHandle: '@ananya_r',
        authorCollege: 'VIT Vellore',
        authorAvatarId: 'circuit-bloom',
        authorTone: 'mint',
        approachLabel: 'Bit-shift View',
        content:
          'In Java or C++, you can also write `(left + right) >>> 1` (unsigned right shift). It avoids signed overflow while compiling to a single fast shift instruction.',
        helpfulCount: 18,
        createdAt: ago(28),
      },
      {
        id: 'ans-101-2',
        authorName: 'Kabir Nair',
        authorHandle: '@kabir_n',
        authorCollege: 'IIIT Hyderabad',
        authorAvatarId: 'ember-hex',
        authorTone: 'amber',
        approachLabel: 'Intuition First',
        content:
          'Think of it as standing at `left` and walking half the distance between `left` and `right` — you never overshoot the maximum integer size.',
        helpfulCount: 11,
        createdAt: ago(19),
      },
    ],
  },
  {
    id: 'doubt-102',
    title: 'When do I use Sliding Window instead of Prefix Sum on arrays?',
    description:
      'Both handle subarray sum problems, yet sliding window breaks when negative numbers appear. How do you decide quickly?',
    subjectId: 'dsa',
    subjectName: 'DSA',
    topicId: 'arrays',
    topicName: 'Arrays',
    authorName: 'Elena Chen',
    authorHandle: '@elena_c',
    authorCollege: 'BITS Pilani',
    authorAvatarId: 'prism-node',
    authorTone: 'primary',
    isCurrentUser: false,
    createdAt: ago(130),
    tags: ['sliding-window', 'prefix-sum'],
    trendingScore: 88,
    instantExplanation: {
      summary:
        'Sliding Window relies on monotonicity: expanding the window increases the sum and shrinking decreases it. Negative numbers break that guarantee.',
      keyTakeaways: [
        'All non-negative values + subarray sum target → Sliding Window (O(n) time, O(1) space).',
        'Negative numbers present → Prefix Sum + Hash Map (O(n) time, O(n) space).',
        'Fixed window size k always works with Sliding Window regardless of sign.',
      ],
      exampleTip: 'Check the constraints line first: "nums[i] >= 0" is your instant green light for sliding window.',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    },
    followUps: [],
    answers: [
      {
        id: 'ans-102-1',
        authorName: 'Devansh Kulkarni',
        authorHandle: '@devansh_k',
        authorCollege: 'VIT Vellore',
        authorAvatarId: 'vector-wing',
        authorTone: 'primary',
        approachLabel: 'Rule of Thumb',
        content:
          'My checklist: Fixed length k? Sliding window. Variable length + negatives? Prefix sum + HashMap. Variable length + strictly positive? Two pointers / sliding window.',
        helpfulCount: 24,
        createdAt: ago(95),
      },
    ],
  },
  {
    id: 'doubt-103',
    title: 'Difference between Process and Thread memory sharing in OS?',
    description:
      'I keep mixing up which segments are shared across threads inside the same process and which remain private.',
    subjectId: 'os',
    subjectName: 'Operating Systems',
    topicId: 'processes',
    topicName: 'Processes & Threads',
    authorName: 'Mira Patel',
    authorHandle: '@mira_p',
    authorCollege: 'NIT Trichy',
    authorAvatarId: 'coral-delta',
    authorTone: 'coral',
    isCurrentUser: false,
    createdAt: ago(215),
    tags: ['os', 'memory', 'threads'],
    trendingScore: 76,
    instantExplanation: {
      summary:
        'Threads within one process share code, heap, and open files, while keeping their own stack, program counter, and CPU registers.',
      keyTakeaways: [
        'Shared: Code (text), Data/Globals, Heap, Open file descriptors.',
        'Private per thread: Stack (local variables & call frames), Registers, PC.',
        'Separate stacks prevent threads from corrupting each other’s function calls.',
      ],
      exampleTip: 'Picture a shared workshop table (heap) where each worker has their own personal notepad (stack).',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    },
    followUps: [],
    answers: [],
  },
  {
    id: 'doubt-104',
    title: 'Why does BCNF fix anomalies that 3NF still misses?',
    description:
      'Can someone share a minimal real-world table example showing where 3NF passes yet redundancy still sneaks in?',
    subjectId: 'dbms',
    subjectName: 'DBMS',
    topicId: 'normalization',
    topicName: 'Normalization',
    authorName: 'Siddharth Rao',
    authorHandle: '@sid_rao',
    authorCollege: 'IIIT Bangalore',
    authorAvatarId: 'chrono-ring',
    authorTone: 'secondary',
    isCurrentUser: false,
    createdAt: ago(310),
    tags: ['dbms', 'bcnf', '3nf'],
    trendingScore: 81,
    instantExplanation: {
      summary:
        '3NF permits a functional dependency X → Y when Y is a prime attribute (part of some candidate key). BCNF removes even that exception unless X is a superkey.',
      keyTakeaways: [
        'Every BCNF relation is strictly in 3NF, though not vice versa.',
        'Classic example: (Student, Subject, Professor) where each Professor teaches only one Subject.',
        'BCNF trades occasional dependency preservation for zero functional redundancy.',
      ],
      exampleTip: 'Check the left-hand side of every non-trivial FD — if it is not a superkey, BCNF fails.',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    },
    followUps: [],
    answers: [],
  },
  {
    id: 'doubt-105',
    title: 'Why does TCP need a 3-way handshake instead of 2-way?',
    description:
      'Couldn’t the client send SYN and server simply reply SYN-ACK? What specific failure does the third ACK prevent?',
    subjectId: 'cn',
    subjectName: 'Computer Networks',
    topicId: 'transport',
    topicName: 'TCP & UDP',
    authorName: 'Nisha Verma',
    authorHandle: '@nisha_v',
    authorCollege: 'DTU Delhi',
    authorAvatarId: 'orbit-spark',
    authorTone: 'primary',
    isCurrentUser: false,
    createdAt: ago(420),
    tags: ['tcp', 'handshake', 'networks'],
    trendingScore: 91,
    instantExplanation: {
      summary:
        'The third ACK confirms to the server that the client actually received the server’s initial sequence number — preventing stale delayed SYNs from opening phantom connections.',
      keyTakeaways: [
        '2-way proves client→server works, not server→client.',
        'Delayed duplicate SYN packets can trick a 2-way server into reserving memory.',
        'Both sides must synchronize independent random Initial Sequence Numbers (ISNs).',
      ],
      exampleTip: 'Think of two-way radio confirmation: "Can you hear me?" → "Yes, can you hear me?" → "Yes!"',
      sourceLabel: 'Instant Preview Explanation (Demo Mock)',
    },
    followUps: [],
    answers: [
      {
        id: 'ans-105-1',
        authorName: 'Arjun Iyer',
        authorHandle: '@arjun_i',
        authorCollege: 'VIT Vellore',
        authorAvatarId: 'apex-lattice',
        authorTone: 'amber',
        approachLabel: 'Sequence Sync',
        content:
          'Without step 3, the server never knows whether its own ISN reached the client or got dropped. It would wait indefinitely holding socket buffers.',
        helpfulCount: 15,
        createdAt: ago(380),
      },
    ],
  },
]
