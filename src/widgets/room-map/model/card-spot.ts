type Point = { x: number; y: number };
type Size = { width: number; height: number };

const EDGE = 12;

/** 장소 카드를 놓을 자리. 핀 아래에 두고, 좁으면 핀과 이름표 위에 둔다. 지도 밖으로는 나가지 않는다. */
export function cardSpot(tip: Point, card: Size, map: Size): Point {
  const lowest = map.height - card.height - EDGE;
  const below = tip.y + 23;
  const above = tip.y - 111 - card.height;
  return {
    x: Math.max(EDGE, Math.min(tip.x - card.width / 2, map.width - card.width - EDGE)),
    y: Math.max(EDGE, Math.min(below <= lowest || above < EDGE ? below : above, lowest)),
  };
}
