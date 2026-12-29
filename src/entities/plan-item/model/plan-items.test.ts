import { expect, test } from "vitest";
import { itemsOn, moveItem, type Day, type PlanItem } from "./plan-items";

const item = (id: number, dayNumber: Day, position: number): PlanItem => ({
  id, dayNumber, position, placeId: id, startTime: null, memo: null, createdByNickname: "영희",
});
const items = [item(3, 1, 2), item(1, 1, 0), item(2, 1, 1), item(4, 2, 0), item(5, null, 0)];
const ids = (list: PlanItem[], day: Day) => itemsOn(list, day).map(({ id }) => id);

test("그날에 담은 것을 순서대로 준다", () => {
  expect(ids(items, 1)).toEqual([1, 2, 3]);
  expect(ids(items, null)).toEqual([5]);
});

test("같은 날에서 순서를 바꾼다", () => {
  expect(ids(moveItem(items, 3, { dayNumber: 1, beforeItemId: 2 }), 1)).toEqual([1, 3, 2]);
  expect(ids(moveItem(items, 1, { dayNumber: 1, beforeItemId: null }), 1)).toEqual([2, 3, 1]);
});

test("다른 날의 가운데로 옮기면 떠난 날에서는 빠진다", () => {
  const moved = moveItem(items, 4, { dayNumber: 1, beforeItemId: 2 });
  expect(ids(moved, 1)).toEqual([1, 4, 2, 3]);
  expect(ids(moved, 2)).toEqual([]);
});

test.each([99, 4])("t39 t67 지워졌거나 다른 날에 있는 항목 앞이면 맨 끝에 놓는다: %i", (beforeItemId) => {
  expect(ids(moveItem(items, 5, { dayNumber: 1, beforeItemId }), 1)).toEqual([1, 2, 3, 5]);
});

test("t68 자기 자신 앞이면 그대로다", () => {
  expect(ids(moveItem(items, 2, { dayNumber: 1, beforeItemId: 2 }), 1)).toEqual([1, 2, 3]);
});
