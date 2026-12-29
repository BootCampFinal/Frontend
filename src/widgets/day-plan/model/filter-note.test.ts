import { expect, test } from "vitest";
import { filterNote } from "./filter-note";

test.each([
  [{ day: "all", dayCount: 3, shownCount: 3 }, undefined],
  [{ day: 2, dayCount: 1, shownCount: 1 }, "‘2일차’만 보고 있어요."],
  [{ day: null, dayCount: 0, shownCount: 0 }, "‘후보지’만 보고 있어요."],
  [{ day: "all", tag: "음식점", dayCount: 3, shownCount: 1 }, "‘음식점’만 보고 있어요. 다른 날에는 음식점이 없어요."],
  [{ day: "all", tag: "카페", dayCount: 3, shownCount: 0 }, "‘카페’만 보고 있어요. 날짜에 담은 카페가 없어요."],
  [{ day: "all", tag: "카페", dayCount: 3, shownCount: 3 }, "‘카페’만 보고 있어요."],
  [{ day: 2, tag: "bar", dayCount: 1, shownCount: 0 }, "‘2일차’, ‘bar’만 보고 있어요. 이날에는 bar인 곳이 없어요."],
] as const)("%j", (seen, text) => {
  expect(filterNote(seen)).toBe(text);
});
