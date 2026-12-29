import type { KakaoMaps } from "../api/load-kakao-maps";
import type { Point } from "./map-focus";

/** 한 곳만 보일 때 너무 가까이 가지 않게 한다. 숫자가 클수록 멀다. */
const CLOSEST = 5;

export type OpenMap = ReturnType<typeof openMap>;

/** 카카오맵을 칸에 편다. 칸이 숨어 있으면 보일 때 자리를 맞춘다. */
export function openMap(maps: KakaoMaps, box: HTMLElement) {
  const map = new maps.Map(box, { center: new maps.LatLng(33.38, 126.55), level: 10 });
  let waiting: Point[] | undefined;

  function settle() {
    if (!box.clientWidth) return;
    const center = map.getCenter();
    map.relayout();
    map.setCenter(center);
    if (!waiting) return;

    const bounds = new maps.LatLngBounds();
    waiting.forEach(({ latitude, longitude }) => bounds.extend(new maps.LatLng(latitude, longitude)));
    waiting = undefined;
    map.setBounds(bounds, 90, 60, 60, 60); // 핀은 좌표에서 위로 솟아 있다
    if (map.getLevel() < CLOSEST) map.setLevel(CLOSEST);
  }

  const watcher = new ResizeObserver(settle);
  watcher.observe(box);

  return {
    maps,
    map,
    /** 이 곳들이 다 보이게 옮긴다. */
    show(points: Point[]) {
      waiting = points;
      settle();
    },
    close() {
      watcher.disconnect();
      box.replaceChildren();
    },
  };
}
