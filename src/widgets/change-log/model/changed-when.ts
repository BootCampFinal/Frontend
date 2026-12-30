import { dayText, isoDate } from "@/shared/lib";

const MINUTE = 60_000;

/** 이 기기의 시간대로 본 날짜. `ago`는 며칠 앞인지다. */
const localDay = (time: Date, ago = 0) => isoDate(time.getFullYear(), time.getMonth(), time.getDate() - ago);

/** 언제 바꿨는지. 묶음 이름은 「오늘」, 「어제」, 「1월 3일 일」이고 때는 「12분 전」, 「어제 21:10」이다. */
export function changedWhen(changedAt: string, now: Date) {
  const time = new Date(changedAt);
  const day = localDay(time);
  const clock = [time.getHours(), time.getMinutes()].map((part) => `${part}`.padStart(2, "0")).join(":");
  if (day === localDay(now, 1)) return { group: "어제", text: `어제 ${clock}` };
  if (day < localDay(now)) return { group: dayText(day), text: `${time.getMonth() + 1}월 ${time.getDate()}일 ${clock}` };

  const minutes = Math.floor((now.getTime() - time.getTime()) / MINUTE);
  if (minutes < 1) return { group: "오늘", text: "방금 전" };
  return { group: "오늘", text: minutes < 60 ? `${minutes}분 전` : `${Math.floor(minutes / 60)}시간 전` };
}
