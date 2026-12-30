import { expect, test } from "vitest";
import { changedWhen } from "./changed-when";

const now = new Date(2027, 0, 1, 14, 0, 30);
const when = (...at: [number, number, number, number, number]) => Object.values(changedWhen(new Date(...at).toISOString(), now)).join(" | ");

test("오늘은 얼마나 지났는지, 그 앞은 날과 시각을 적는다", () => {
  expect(when(2027, 0, 1, 14, 0)).toBe("오늘 | 방금 전");
  expect(when(2027, 0, 1, 13, 48)).toBe("오늘 | 12분 전");
  expect(when(2027, 0, 1, 12, 50)).toBe("오늘 | 1시간 전");
  expect(when(2026, 11, 31, 21, 5)).toBe("어제 | 어제 21:05");
  expect(when(2026, 11, 28, 9, 30)).toBe("12월 28일 월 | 12월 28일 09:30");
});

test("이 기기의 시계가 조금 늦어도 방금 전이다", () => {
  expect(when(2027, 0, 1, 14, 3)).toBe("오늘 | 방금 전");
});
