import { expect, test } from "vitest";
import { dayColor } from "@/shared/lib";
import { NO_DAY_COLOR, toRoomPins, type PinSource } from "./room-pins";

const tags: PinSource["tags"] = [
  { id: 1, name: "명소", code: "SIGHT" },
  { id: 2, name: "야경", code: "CUSTOM" },
  { id: 3, name: "새 태그", code: "NEW_CODE" },
];
const place = (id: number, tagId = 1) => ({ id, tagId, name: `장소${id}`, latitude: 33.4, longitude: 126.5 });
const item = (placeId: number, dayNumber: number | null, position: number) => ({
  id: placeId * 100 + (dayNumber ?? 0) * 10 + position,
  placeId,
  dayNumber,
  position,
});
const pinsOf = (planItems: PinSource["planItems"], places = [place(1), place(2)]) =>
  toRoomPins({ tags, places, planItems });

test("날짜마다 색이 다르고 그날의 순서 번호가 붙는다", () => {
  const [first, second] = pinsOf([item(1, 1, 0), item(2, 2, 0)]);
  expect(first).toMatchObject({ color: dayColor(1), text: "1", label: "장소1, 명소, 1일차 1번째" });
  expect(second).toMatchObject({ color: dayColor(2), text: "1" });
  expect(first.color).not.toBe(second.color);
});

test("순서를 바꾸면 번호도 바뀐다", () => {
  expect(pinsOf([item(1, 1, 0), item(2, 1, 1)]).map((pin) => pin.text)).toEqual(["1", "2"]);
  expect(pinsOf([item(1, 1, 1), item(2, 1, 0)]).map((pin) => pin.text)).toEqual(["2", "1"]);
});

test("가운데 항목이 빠져 순서 값이 비어도 번호는 이어진다", () => {
  expect(pinsOf([item(1, 1, 0), item(2, 1, 4)]).map((pin) => pin.text)).toEqual(["1", "2"]);
});

test("날짜에 담지 않은 후보지와 날짜 미정 칸에만 있는 곳은 회색이고 번호가 없다", () => {
  for (const pin of pinsOf([item(2, null, 0)])) {
    expect(pin).toMatchObject({ color: NO_DAY_COLOR, text: null });
    expect(pin.label).toContain("후보지");
  }
});

test("여러 날에 담은 곳은 첫 날짜 색에 날짜 수가 보인다", () => {
  const [pin] = pinsOf([item(1, 3, 0), item(2, 2, 0), item(1, 2, 1)]);
  expect(pin).toMatchObject({ color: dayColor(2), text: "2일", label: "장소1, 명소, 2일차 2번째, 3일차 1번째" });
});

test("같은 날에 두 번 담은 곳은 하루로 세고 앞선 번호를 쓴다", () => {
  const [pin] = pinsOf([item(1, 1, 2), item(2, 1, 1), item(1, 1, 0)]);
  expect(pin.text).toBe("1");
});

test("색 10가지를 돌려쓴다", () => {
  expect(new Set(Array.from({ length: 10 }, (_, i) => dayColor(i + 1))).size).toBe(10);
  expect(dayColor(11)).toBe(dayColor(1));
});

test("태그를 핀에 넘기고, 찾지 못한 태그와 모르는 코드는 기타로 본다", () => {
  const pins = pinsOf([], [place(1, 2), place(2, 99), place(3, 3)]);
  expect(pins.map((pin) => pin.tagCode)).toEqual(["CUSTOM", "ETC", "ETC"]);
});

test("하루만 골라 보면 여러 날에 담은 곳도 그날의 색과 순서로 보인다", () => {
  const items = [item(1, 1, 0), item(2, 3, 0), item(1, 3, 1)];
  const [pin] = toRoomPins({ tags, places: [place(1), place(2)], planItems: items }, 3);
  expect(pin).toMatchObject({ color: dayColor(3), text: "2", stops: [{ day: 1, order: 1 }, { day: 3, order: 2 }] });
});
