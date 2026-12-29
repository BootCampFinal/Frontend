import { expect, test } from "vitest";
import { clockText, toClock, toTime } from "./clock";

test.each([
  ["00:00", "오전 12:00"],
  ["09:05", "오전 9:05"],
  ["12:00", "오후 12:00"],
  ["13:00", "오후 1:00"],
  ["23:55", "오후 11:55"],
])("%s은 %s", (time, text) => {
  expect(clockText(time)).toBe(text);
  expect(toTime(toClock(time))).toBe(time);
});
