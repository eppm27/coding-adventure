import { questions } from './questions.js';

// Beginner questions only: the warm-up should feel like a warm-up.
const pool = questions.filter((q) => q.difficulty === 'beginner');

// A small seeded generator, so everyone sees the same question and order on the same day.
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Today's warm-up question with its options shuffled, each carrying its "why".
export function warmUpFor(date) {
  const day = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  const random = seeded(day);
  const question = pool[Math.floor(random() * pool.length)];
  const options = question.options.map((text, index) => ({
    text,
    correct: index === question.answer,
    why: question.why[index],
  }));
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return {
    id: question.id,
    question: question.question,
    explanation: question.explanation,
    options,
  };
}
