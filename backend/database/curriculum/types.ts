export interface SeedQuestion {
  prompt: string
  options: [string, string, string, string]
  correctIndex: 0 | 1 | 2 | 3
  explanation: string
}

export interface SeedLevel {
  number: number
  title: string
  subtitle: string
  xpReward: number
  estimatedMinutes: number
  conceptIntro: string
  keyPoints: string[]
  codeSnippet?: string
  question: SeedQuestion
}

export interface SeedTopicBundle {
  subjectId: string
  topicId: string
  name: string
  tagline: string
  tone: string
  iconName: string
  sortOrder: number
  levels: SeedLevel[]
}

/** Compact tuple helper keeping 300 real unique levels clean and maintainable. */
export type CompactLevel = [
  title: string,
  subtitle: string,
  intro: string,
  points: [string, string],
  prompt: string,
  options: [string, string, string, string],
  correctIndex: 0 | 1 | 2 | 3,
  explanation: string,
  codeSnippet?: string,
]

export function expandTopic(
  subjectId: string,
  topicId: string,
  name: string,
  tagline: string,
  tone: string,
  iconName: string,
  sortOrder: number,
  rows: CompactLevel[],
): SeedTopicBundle {
  return {
    subjectId,
    topicId,
    name,
    tagline,
    tone,
    iconName,
    sortOrder,
    levels: rows.map((r, i) => ({
      number: i + 1,
      title: r[0],
      subtitle: r[1],
      xpReward: 55 + i * 5 + (i === 9 ? 25 : 0),
      estimatedMinutes: i < 4 ? 3 : i < 8 ? 4 : 5,
      conceptIntro: r[2],
      keyPoints: r[3],
      codeSnippet: r[8],
      question: {
        prompt: r[4],
        options: r[5],
        correctIndex: r[6],
        explanation: r[7],
      },
    })),
  }
}
