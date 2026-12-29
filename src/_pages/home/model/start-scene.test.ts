import { expect, test } from "vitest";
import { meltedOutline } from "./question-to-pin";
import { END, startScene } from "./start-scene";

const land = { x: 2, y: 3, size: 0.2 };

test("남색 물음표가 돌면서 빨간 핀이 되고, 점은 얼굴이 된다", () => {
  const first = startScene(0.7, land);
  expect(first.body).toMatchObject({ pin: 0, color: "navy" });
  expect(first.dot.face).toBe(0);
  expect(startScene(1.36, land).body.color).toBe("yellow");
  const turned = startScene(1.7, land);
  expect(turned.body).toMatchObject({ pin: 1, color: "coral" });
  expect(turned.dot.face).toBe(1);
});

test("핀이 된 뒤에 모자를 쓰고 한 번 윙크한다", () => {
  expect(startScene(1.6, land).hat).toBeNull();
  expect(startScene(2.1, land).hat).toEqual({ shown: 1, fall: 0 });
  expect([2.2, 2.6, 2.95].map((t) => startScene(t, land).dot.wink)).toEqual([false, true, false]);
});

test("마지막에는 정한 자리에 정한 크기로 앉는다", () => {
  const { pose, tall } = startScene(END, land).body;
  expect(pose.slice(4)).toEqual([land.x, land.y]);
  expect(tall).toBeCloseTo(land.size);
});

test("물음표도 핀도 테두리가 하나로 이어진다", () => {
  for (const pin of [0, 0.3, 0.7, 1]) expect(meltedOutline(pin)).toHaveLength(1);
  const [pin] = meltedOutline(1);
  expect(Math.max(...pin.map(([, y]) => y))).toBeCloseTo(2.82, 1);
  expect(Math.max(...pin.map(([x]) => x))).toBeCloseTo(1, 1);
});
