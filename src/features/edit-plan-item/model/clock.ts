export type Half = "오전" | "오후";
export type Clock = { half: Half; hour: number; minute: number };

export const HALVES: Half[] = ["오전", "오후"];
export const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
export const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

export const twoDigits = (number: number) => String(number).padStart(2, "0");

/** 「13:05」를 오후 1시 5분으로 나눈다. 0시는 오전 12시, 12시는 오후 12시다. */
export function toClock(time: string): Clock {
  const [hours, minute] = time.split(":").map(Number);
  return { half: hours < 12 ? "오전" : "오후", hour: hours % 12 || 12, minute };
}

export const toTime = ({ half, hour, minute }: Clock) =>
  `${twoDigits((hour % 12) + (half === "오후" ? 12 : 0))}:${twoDigits(minute)}`;

/** 「오후 1:05」 */
export function clockText(time: string) {
  const { half, hour, minute } = toClock(time);
  return `${half} ${hour}:${twoDigits(minute)}`;
}
