type Answer = "A" | "B" | "C" | "D";
export function results<T extends { correct: Answer; topic: string }>(
  questions: T[],
  answers: Answer[],
) {
  const missed = questions.filter((q, i) => answers[i] !== q.correct);
  return {
    missed,
    score: questions.length - missed.length,
    topics: [...new Set(missed.map((q) => q.topic).filter(Boolean))],
  };
}
export function clampPanel(width: number) {
  return Math.max(320, Math.min(500, width));
}
export function chapterAt(
  chapters: { startPage?: number; endPage?: number; value: string }[],
  page: number,
) {
  return chapters.find(
    (c) =>
      c.startPage && c.startPage <= page && (c.endPage ?? Infinity) >= page,
  )?.value;
}
