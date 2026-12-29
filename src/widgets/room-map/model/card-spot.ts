type Point = { x: number; y: number };
type Size = { width: number; height: number };

const EDGE = 12;

/** 카드를 놓을 자리. 핀 아래에 두고, 좁으면 핀과 이름표 위에, 거기도 좁으면 옆에 둔다. 지도 밖으로는 나가지 않는다. */
export function cardSpot(tip: Point, card: Size, map: Size): Point {
  const lowest = map.height - card.height - EDGE;
  const below = tip.y + 23;
  const above = tip.y - 111 - card.height;
  const beside = tip.x < map.width / 2 ? tip.x + 30 : tip.x - 30 - card.width;
  const [x, y] =
    below <= lowest
      ? [tip.x - card.width / 2, below]
      : above >= EDGE
        ? [tip.x - card.width / 2, above]
        : [beside, tip.y - card.height / 2];
  return {
    x: Math.max(EDGE, Math.min(x, map.width - card.width - EDGE)),
    y: Math.max(EDGE, Math.min(y, lowest)),
  };
}
