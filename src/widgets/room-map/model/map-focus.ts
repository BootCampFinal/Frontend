import type { Area } from "@/features/search-place";

export type Point = { latitude: number; longitude: number };

/** 제주도. 지도 가장자리의 여백까지 더해 섬이 다 보이도록 양 끝보다 조금 안쪽으로 잡았다. */
export const JEJU: Point[] = [
  { latitude: 33.19, longitude: 126.2 },
  { latitude: 33.57, longitude: 126.92 },
];

/** 이 곳들을 모두 담는 가장 작은 범위 */
export const areaOf = (points: Point[]): Area => {
  const [latitudes, longitudes] = [points.map(({ latitude }) => latitude), points.map(({ longitude }) => longitude)];
  return { south: Math.min(...latitudes), west: Math.min(...longitudes), north: Math.max(...latitudes), east: Math.max(...longitudes) };
};

/** 지도에 다 보여야 하는 곳들. 먼저 적은 것부터 보고, 하나도 없으면 제주도다 (F-MAP-01). */
export const focusPoints = (...choices: Point[][]) => choices.find((points) => points.length > 0) ?? JEJU;
