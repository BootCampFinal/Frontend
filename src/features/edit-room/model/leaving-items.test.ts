import { expect, test } from "vitest";
import { leavingItems } from "./leaving-items";

const items = [1, 1, 2, 3, 3, null].map((dayNumber) => ({ dayNumber }));

test.each([
  ["하루를 줄이면 그날 것만 센다", 3, 2, "3일차에 담은 2곳"],
  ["이틀을 줄이면 두 날을 함께 센다", 3, 1, "2~3일차에 담은 3곳"],
  ["기간을 없애면 날짜에 담은 것을 모두 센다", 3, 0, "날짜에 담은 5곳"],
  ["그대로면 없다", 3, 3, ""],
  ["늘리면 없다", 3, 5, ""],
  ["비어 있는 날만 없어지면 알리지 않는다", 5, 3, ""],
])("%s", (_, from, to, expected) => {
  expect(leavingItems(items, from, to)).toBe(expected);
});
