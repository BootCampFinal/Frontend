type Item = { dayNumber: number | null };

/** 「3일차에 담은 2곳」. `from`일을 `to`일로 줄이면 날짜 미정 칸으로 옮겨질 것이고, 없으면 빈 글자다 (T-14, T-58). */
export function leavingItems(items: Item[], from: number, to: number) {
  const count = items.filter(({ dayNumber }) => dayNumber !== null && dayNumber > to).length;
  if (count === 0) return "";
  if (to === 0) return `날짜에 담은 ${count}곳`;
  return `${to + 1 === from ? from : `${to + 1}~${from}`}일차에 담은 ${count}곳`;
}
