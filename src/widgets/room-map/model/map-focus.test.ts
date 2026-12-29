import { expect, test } from "vitest";
import { focusPoints, JEJU } from "./map-focus";

const place = (id: number) => ({ id, tagId: 1, name: `장소${id}`, latitude: 33 + id / 10, longitude: 126.5 });
const item = (placeId: number, dayNumber: number | null) => ({ id: placeId, placeId, dayNumber, position: 0 });
const places = [place(1), place(2), place(3)];
const planItems = [item(1, 1), item(2, 2), item(3, null)];

test("고른 날에 담은 곳에 맞춘다", () => {
  expect(focusPoints({ places, planItems, day: 2, found: [] })).toEqual([places[1]]);
});

test("고른 날이 비었거나 날짜를 정하지 않았으면 담은 곳 전체에 맞춘다", () => {
  expect(focusPoints({ places, planItems, day: 3, found: [] })).toEqual(places);
  expect(focusPoints({ places, planItems, day: 0, found: [] })).toEqual(places);
});

test("담은 곳이 없으면 제주도다", () => {
  expect(focusPoints({ places: [], planItems: [], day: 1, found: [] })).toBe(JEJU);
});

test("검색 결과가 있으면 거기에 맞춘다", () => {
  const found = [{ latitude: 33.5, longitude: 126.9 }];
  expect(focusPoints({ places, planItems, day: 1, found })).toBe(found);
});
