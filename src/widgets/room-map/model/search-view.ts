import type { Area } from "@/features/search-place";
import type { KakaoMap, KakaoMaps, LatLng } from "../api/load-kakao-maps";
import type { Point } from "./map-focus";

type View = { center: LatLng; level: number; area: Area };

/** 저절로 옮긴 지도를 이만큼 보고 있었으면, 이제 그곳을 보고 있는 것으로 여긴다. */
const SETTLED = 3_000;
/** 화면의 10분의 1은 옮겨야 다른 곳을 보는 것이다. */
const STRAY = 0.1;

const isIn = ({ south, west, north, east }: Area) => ({ latitude, longitude }: Point) =>
  latitude >= south && latitude <= north && longitude >= west && longitude <= east;

/**
 * 장소를 찾는 동안의 지도. 보던 곳에 결과가 없으면 결과가 있는 곳으로 저절로 옮긴다 (F-PLACE-01).
 * 「커」만 적은 순간에 먼 곳으로 옮겨져도 「커피숍」은 이용자가 보던 곳에서 찾아야 하므로, 옮기기 전의 자리를 기억한다.
 */
export function searchView(maps: KakaoMaps, map: KakaoMap, fit: (points: Point[]) => void) {
  let home: View | undefined; // 저절로 옮기기 전에 보던 곳
  let movedAt = 0;
  let last: View | undefined; // 마지막 결과를 보인 자리
  const listeners = new Set<() => void>();

  function now(): View {
    const [from, to] = [map.getBounds().getSouthWest(), map.getBounds().getNorthEast()];
    return {
      center: map.getCenter(),
      level: map.getLevel(),
      area: { south: from.getLat(), west: from.getLng(), north: to.getLat(), east: to.getLng() },
    };
  }

  /** 결과를 보인 뒤에 이용자가 지도를 옮기거나 키웠는지 */
  function strayed() {
    if (!last) return false;
    const { center, level, area } = last;
    const north = Math.abs(map.getCenter().getLat() - center.getLat()) / (area.north - area.south);
    const east = Math.abs(map.getCenter().getLng() - center.getLng()) / (area.east - area.west);
    return map.getLevel() !== level || Math.max(north, east) > STRAY;
  }

  /** 이용자가 보고 있는 곳. 저절로 옮긴 직후에는 옮기기 전의 자리다. */
  function base() {
    if (home && (strayed() || Date.now() - movedAt > SETTLED)) home = undefined;
    return home ?? now();
  }

  function settle() {
    last = now();
    listeners.forEach((listener) => listener());
  }

  return {
    base: () => base().area,
    /** 결과가 하나도 안 보이면 보이는 곳으로 옮긴다. */
    reveal(points: Point[]) {
      const from = base();
      if (points.some(isIn(from.area))) {
        if (home) {
          map.setLevel(home.level);
          map.setCenter(home.center);
        }
        home = undefined;
      } else {
        home = from;
        movedAt = Date.now();
        fit(points);
      }
      settle();
    },
    /** 지금 보이는 곳을 새 기준으로 삼는다. */
    here() {
      home = undefined;
      settle();
      return now().area;
    },
    strayed,
    /** `strayed`가 바뀔 수 있을 때마다 부른다. 돌려준 함수를 부르면 그만둔다. */
    onStray(listener: () => void) {
      listeners.add(listener);
      maps.event.addListener(map, "idle", listener);
      return () => {
        listeners.delete(listener);
        maps.event.removeListener(map, "idle", listener);
      };
    },
  };
}
