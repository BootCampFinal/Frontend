import { expect, test } from "vitest";
import { withObject } from "./with-object";

test.each([
  ["기장시장", "기장시장을"],
  ["전포카페거리", "전포카페거리를"],
  ["남산타워 (서울)", "남산타워 (서울)을"],
  ["카페 101", "카페 101을"],
  ["스튜디오 24", "스튜디오 24를"],
  ["Cafe", "Cafe을(를)"],
])("이름에 맞춰 「을」과 「를」을 붙인다: %s", (name, expected) => {
  expect(withObject(name)).toBe(expected);
});
