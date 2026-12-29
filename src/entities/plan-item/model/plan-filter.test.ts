import { expect, test } from "vitest";
import { isShown, type PlanFilter } from "./plan-filter";

const places = [
  { id: 1, tagId: 21 },
  { id: 2, tagId: 22 },
  { id: 3, tagId: 21 },
  { id: 4, tagId: 21 },
];
const items = [
  { placeId: 1, dayNumber: 1 },
  { placeId: 1, dayNumber: 3 },
  { placeId: 2, dayNumber: 3 },
  { placeId: 4, dayNumber: null },
];
const shown = (filter: PlanFilter) => places.filter((place) => isShown(filter, place, items)).map(({ id }) => id);

test("날짜, 후보지, 태그로 고르고, 함께 고르면 둘 다 맞는 곳만 남는다", () => {
  expect(shown({ day: "all" })).toEqual([1, 2, 3, 4]);
  expect(shown({ day: 3 })).toEqual([1, 2]);
  expect(shown({ day: null })).toEqual([3, 4]);
  expect(shown({ day: "all", tagId: 21 })).toEqual([1, 3, 4]);
  expect(shown({ day: 3, tagId: 21 })).toEqual([1]);
  expect(shown({ day: 1, tagId: 22 })).toEqual([]);
});
