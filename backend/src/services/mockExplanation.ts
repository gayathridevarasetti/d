/**
 * Structured deterministic demo explanation helper (NO external AI backend connected).
 */
export function buildServerMockExplanation(
  title: string,
  description: string,
  subjectId: string,
  topicId: string,
): { summary: string; takeaways: string[]; tip: string } {
  const combined = `${title} ${description}`.toLowerCase()
  if (combined.includes('overflow') || combined.includes('edge') || combined.includes('bound')) {
    return {
      summary: `In ${topicId} (${subjectId}), verify boundary invariants for empty, single-element, and max-index cases before optimizing.`,
      takeaways: [
        'Use left + (right - left) / 2 to avoid 32-bit midpoint overflow.',
        'Trace indices 0, 1, and n-1 explicitly.',
      ],
      tip: 'Write your loop invariant in one sentence before stepping through the first iteration.',
    }
  }
  return {
    summary: `[Demo Mock] Break "${title}" into a concrete 4-element example inside ${topicId} (${subjectId}) and isolate the core invariant.`,
    takeaways: [
      'Compare brute-force intuition against the bottleneck operation.',
      'Review community peer answers to compare alternative approaches.',
    ],
    tip: 'Ask a follow-up question below to explore edge cases further.',
  }
}
