import { dayName, type PlanFilter } from "@/entities/plan-item";

type Seen = {
  day: PlanFilter["day"];
  /** 고른 태그의 이름 */
  tag?: string;
  /** 고른 날의 수 */
  dayCount: number;
  /** 그 가운데 보이는 날의 수 */
  shownCount: number;
};

/** 일정에 일부만 보일 때 까닭을 알리는 글. 다 보이면 없다. */
export function filterNote({ day, tag, dayCount, shownCount }: Seen) {
  const picked = [day === "all" ? "" : `‘${day === null ? "후보지" : dayName(day)}’`, tag ? `‘${tag}’` : ""].filter(Boolean);
  if (picked.length === 0) return undefined;
  const only = `${picked.join(", ")}만 보고 있어요.`;
  if (!tag || day === null || shownCount === dayCount) return only;
  const where = typeof day === "number" ? "이날에는" : shownCount > 0 ? "다른 날에는" : "날짜에 담은";
  return `${only} ${where} ${withSubject(tag)} 없어요.`;
}

/** 「음식점이」, 「카페가」. 한글로 끝나지 않으면 받침을 알 수 없어 「cafe인 곳이」라고 쓴다. */
function withSubject(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}인 곳이`;
  return `${word}${code % 28 > 0 ? "이" : "가"}`;
}
