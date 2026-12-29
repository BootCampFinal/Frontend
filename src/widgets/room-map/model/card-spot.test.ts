import { expect, test } from "vitest";
import { cardSpot } from "./card-spot";

const card = { width: 300, height: 200 };
const map = { width: 676, height: 823 };

test("핀 아래에 두고, 자리가 없으면 위에 둔다", () => {
  expect(cardSpot({ x: 338, y: 400 }, card, map)).toEqual({ x: 188, y: 423 });
  expect(cardSpot({ x: 338, y: 700 }, card, map)).toEqual({ x: 188, y: 389 });
});

test("가장자리에서도 지도 안에 머문다", () => {
  expect(cardSpot({ x: 5, y: 5 }, card, map)).toEqual({ x: 12, y: 28 });
  expect(cardSpot({ x: 670, y: 400 }, card, map).x).toBe(364);
});

test("위아래에 자리가 없으면 넓은 쪽 옆에 두어 핀을 가리지 않는다", () => {
  const tall = { width: 296, height: 454 };
  expect(cardSpot({ x: 200, y: 420 }, tall, map)).toEqual({ x: 230, y: 193 });
  expect(cardSpot({ x: 400, y: 420 }, tall, map)).toEqual({ x: 74, y: 193 });
  expect(cardSpot({ x: 200, y: 560 }, tall, map).y).toBe(333);
});
