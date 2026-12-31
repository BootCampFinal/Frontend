import { countDays, textLength, type Period } from "@/shared/lib";
import type { Warning } from "@/shared/ui";
import type { Journey } from "./journey";

export type RoomValues = Period & Journey & { name: string; description: string };
export type RoomErrors = { name?: string; description?: string; period?: Warning };

const MAX_DAYS = 30;

/** 너무 긴 기간은 만들기를 누르기 전에도 알린다. */
export const isTooLong = ({ startDate, endDate }: Period) =>
  startDate !== null && endDate !== null && countDays(startDate, endDate) > MAX_DAYS;

/** 만들 때와 고칠 때가 같다. 규칙은 Docs의 F-ROOM-01과 API-08을 따른다 (T-07~T-13). */
export function checkRoom(values: Omit<RoomValues, keyof Journey>): RoomErrors {
  const errors: RoomErrors = {};
  const name = values.name.trim();
  if (!name) errors.name = "회의실 이름을 적어 주세요.";
  if (textLength(name) > 30) errors.name = "30자까지 적을 수 있어요.";
  if (textLength(values.description.trim()) > 200) errors.description = "200자까지 적을 수 있어요.";
  const period = checkPeriod(values);
  if (period) errors.period = period;
  return errors;
}

export function checkPeriod({ startDate, endDate }: Period): Warning | undefined {
  if (!startDate && !endDate) return;
  if (!startDate || !endDate)
    return { title: "돌아오는 날을 골라 주세요", detail: "하루 여행이면 같은 날을 한 번 더 눌러 주세요." };
  const days = countDays(startDate, endDate);
  if (days < 1) return { title: "돌아오는 날이 가는 날보다 빨라요", detail: "날짜를 다시 골라 주세요." };
  if (days > MAX_DAYS) {
    const extra = days - MAX_DAYS;
    return {
      title: `${days}일을 골랐어요`,
      detail: `한 번에 최대 ${MAX_DAYS}일까지 돼요. ${extra === 1 ? "하루를" : `${extra}일을`} 줄여 주세요.`,
    };
  }
}
