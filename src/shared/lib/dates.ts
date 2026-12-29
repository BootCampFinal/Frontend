const DAY = 24 * 60 * 60 * 1000;

/** 여행 기간. 날짜는 「2027-02-06」처럼 적는다. */
export type Period = { startDate: string | null; endDate: string | null };

/** 날짜는 「2027-02-06」 글자로만 다룬다. 시간대 때문에 하루가 밀리지 않게 계산은 UTC로 한다. */
export const isoDate = (year: number, month: number, day: number) =>
  new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);

/** 이 기기의 오늘. */
export function today() {
  const now = new Date();
  return isoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

/** 시작일을 포함해 며칠인지. 종료일이 더 빠르면 0 이하다. */
export const countDays = (start: string, end: string) => (Date.parse(end) - Date.parse(start)) / DAY + 1;

export const stayText = (days: number) => (days === 1 ? "당일치기" : `${days - 1}박 ${days}일`);

export function periodText({ startDate, endDate }: Period) {
  if (!startDate || !endDate) return "날짜 미정";
  const start = startDate.replaceAll("-", ". ");
  if (startDate === endDate) return start;
  const sameYear = startDate.slice(0, 4) === endDate.slice(0, 4);
  return `${start} – ${(sameYear ? endDate.slice(5) : endDate).replaceAll("-", ". ")}`;
}

/** 여행하는 날짜들. 기간을 정하지 않았으면 비어 있다. */
export function tripDates({ startDate, endDate }: Period) {
  if (!startDate || !endDate) return [];
  return Array.from({ length: countDays(startDate, endDate) }, (_, index) =>
    new Date(Date.parse(startDate) + index * DAY).toISOString().slice(0, 10),
  );
}

/** 처음 고를 일차. 여행 중이면 오늘, 아니면 첫째 날이다 (F-MAP-01). */
export const firstDay = (dates: string[]) => Math.max(dates.indexOf(today()), 0) + 1;

/** 「1월 22일 금」 */
export function dayText(date: string) {
  const day = new Date(date);
  return `${day.getUTCMonth() + 1}월 ${day.getUTCDate()}일 ${"일월화수목금토"[day.getUTCDay()]}`;
}

/** 「1월 22일 금 – 24일 일 · 2박 3일」 */
export function tripText({ startDate, endDate }: Period) {
  if (!startDate || !endDate) return "날짜 미정";
  const stay = stayText(countDays(startDate, endDate));
  if (startDate === endDate) return `${dayText(startDate)} · ${stay}`;
  const sameMonth = startDate.slice(0, 7) === endDate.slice(0, 7);
  const end = sameMonth ? dayText(endDate).replace(/^\d+월 /, "") : dayText(endDate);
  return `${dayText(startDate)} – ${end} · ${stay}`;
}

/** 화면 읽기 프로그램이 읽을 날짜. */
export const spokenDate = (date: string) =>
  new Date(date).toLocaleDateString("ko-KR", { dateStyle: "full", timeZone: "UTC" });

/** 그 달의 날짜들과, 1일 앞에 비워 둘 칸 수. */
export function monthDays(year: number, month: number) {
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return {
    blanks: new Date(Date.UTC(year, month, 1)).getUTCDay(),
    days: Array.from({ length: count }, (_, index) => isoDate(year, month, index + 1)),
  };
}
