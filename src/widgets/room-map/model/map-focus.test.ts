import { expect, test } from "vitest";
import { focusPoints, JEJU } from "./map-focus";

const here = [{ latitude: 33.4, longitude: 126.5 }];
const there = [{ latitude: 35.1, longitude: 129 }];

test("앞의 것부터 보고, 하나도 없으면 제주도다", () => {
  expect(focusPoints([], here, there)).toBe(here);
  expect(focusPoints([], [])).toBe(JEJU);
});
