import type { KakaoMaps, LatLng } from "../api/load-kakao-maps";
import { areaOf, type Point } from "./map-focus";
import { searchView } from "./search-view";

/** 한 곳만 보일 때 너무 가까이 가지 않게 한다. 숫자가 클수록 멀다. */
const CLOSEST = 5;

const toPoint = (at: LatLng): Point => ({ latitude: at.getLat(), longitude: at.getLng() });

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
    fit(waiting);
    waiting = undefined;
  }

  function fit(points: Point[]) {
    const bounds = new maps.LatLngBounds();
    points.forEach(({ latitude, longitude }) => bounds.extend(new maps.LatLng(latitude, longitude)));
    map.setBounds(bounds, 150, 60, 60, 60); // 위에는 골라 보기 줄이 있고, 핀은 좌표에서 위로 솟아 있다
    if (map.getLevel() < CLOSEST) map.setLevel(CLOSEST);
  }

  const watcher = new ResizeObserver(settle);
  watcher.observe(box);
  const search = searchView(maps, map, fit);

  return {
    maps,
    map,
    /** 이 곳들이 다 보이게 옮긴다. */
    show(points: Point[]) {
      waiting = points;
      settle();
    },
    search,
    /** 장소를 찾을 때 기준이 되는 범위. 지도를 아직 펴 보지 않았으면 펼 때 보일 곳들이다. */
    searchArea: () => (waiting ? areaOf(waiting) : search.base()),
    /** 찾은 곳이 보이게 한다. 칸이 숨어 있으면 보던 자리에 둔다. */
    reveal(points: Point[]) {
      if (box.clientWidth) search.reveal(points);
    },
    size: () => ({ width: box.clientWidth, height: box.clientHeight }),
    /** 지도 칸의 왼쪽 위에서 잰 자리 */
    pointOf: ({ latitude, longitude }: Point) =>
      map.getProjection().containerPointFromCoords(new maps.LatLng(latitude, longitude)),
    /** 지도 칸의 왼쪽 위에서 잰 자리에 있는 좌표 */
    pointAt: ({ x, y }: { x: number; y: number }) => toPoint(map.getProjection().coordsFromContainerPoint(new maps.Point(x, y))),
    /** 지도를 누를 때마다 부른다. 지도를 끌어 옮긴 것은 누른 것이 아니다. 돌려준 함수를 부르면 그만둔다. */
    onClick(listener: (at: Point) => void) {
      const heard = (event: { latLng: LatLng }) => listener(toPoint(event.latLng));
      maps.event.addListener(map, "click", heard);
      return () => maps.event.removeListener(map, "click", heard);
    },
    /** 지도가 움직일 때마다 부른다. 돌려준 함수를 부르면 그만둔다. */
    onMove(listener: () => void) {
      const types = ["bounds_changed", "idle"] as const;
      types.forEach((type) => maps.event.addListener(map, type, listener));
      return () => types.forEach((type) => maps.event.removeListener(map, type, listener));
    },
    close() {
      watcher.disconnect();
      box.replaceChildren();
    },
  };
}
