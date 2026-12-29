import { expect, test } from "vitest";
import { isMoved, itemsOn, landing, moveItem, nextSpot, type Day, type PlanItem } from "./plan-items";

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

test("제자리에 놓은 것은 옮긴 것이 아니다", () => {
  expect(isMoved(items, 2, { dayNumber: 1, beforeItemId: 3 })).toBe(false);
  expect(isMoved(items, 3, { dayNumber: 1, beforeItemId: null })).toBe(false);
  expect(isMoved(items, 2, { dayNumber: 1, beforeItemId: null })).toBe(true);
  expect(isMoved(items, 2, { dayNumber: 2, beforeItemId: null })).toBe(true);
  expect(isMoved(items, 99, { dayNumber: 2, beforeItemId: null })).toBe(false); // 그사이 지워졌다
});

test("골라 보는 중에 보이는 순서가 그대로면 숨은 항목과의 순서도 그대로 둔다", () => {
  const visible = items.filter(({ id }) => id !== 2); // 1일차는 1, (2), 3
  expect(landing(items, visible, 1, { dayNumber: 1, beforeItemId: 3 })).toEqual({ dayNumber: 1, beforeItemId: 2 });
  expect(landing(items, visible, 3, { dayNumber: 1, beforeItemId: null })).toEqual({ dayNumber: 1, beforeItemId: null });
  expect(landing(items, visible, 3, { dayNumber: 1, beforeItemId: 1 })).toEqual({ dayNumber: 1, beforeItemId: 1 });
  expect(landing(items, visible, 4, { dayNumber: 1, beforeItemId: 3 })).toEqual({ dayNumber: 1, beforeItemId: 3 });
});

test.each<[string, number, -1 | 1, unknown]>([
  ["한 칸 위", 2, -1, { dayNumber: 1, beforeItemId: 1 }],
  ["한 칸 아래", 1, 1, { dayNumber: 1, beforeItemId: 3 }],
  ["그날의 맨 끝", 2, 1, { dayNumber: 1, beforeItemId: null }],
  ["다음 날의 처음", 3, 1, { dayNumber: 2, beforeItemId: 4 }],
  ["빈 날", 4, 1, { dayNumber: 3, beforeItemId: null }],
  ["앞날의 맨 끝", 4, -1, { dayNumber: 1, beforeItemId: null }],
  ["첫날의 위는 날짜 미정", 1, -1, { dayNumber: null, beforeItemId: null }],
  ["더 갈 곳이 없음", 5, -1, undefined],
])("키보드로 옮길 자리: %s", (_, id, step, spot) => {
  expect(nextSpot(items, [null, 1, 2, 3], id, step)).toEqual(spot);
});
