const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "방금" · "5분 전" · "3시간 전" · "어제" · "12. 7." */
export function formatRelativeTime(
  time: number,
  now: number = Date.now(),
): string {
  const diff = Math.max(0, now - time);
  if (diff < MINUTE) return "방금";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  if (diff < 2 * DAY) return "어제";
  const d = new Date(time);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  return sameYear
    ? `${d.getMonth() + 1}. ${d.getDate()}.`
    : `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
}
