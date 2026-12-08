export type ReviewVerdict = "miss" | "hard" | "got";

export function scheduleReview(verdict: ReviewVerdict, previousDays: number, now: Date) {
  let intervalDays = 1;
  if (verdict === "miss") intervalDays = 0;
  if (verdict === "got") intervalDays = Math.min(180, Math.max(3, previousDays * 2));
  const delayMinutes = intervalDays === 0 ? 1 : intervalDays * 24 * 60;
  return { intervalDays, nextReview: new Date(now.getTime() + delayMinutes * 60_000) };
}
