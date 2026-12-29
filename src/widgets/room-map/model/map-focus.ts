export type Point = { latitude: number; longitude: number };

/** 제주도. 지도 가장자리의 여백까지 더해 섬이 다 보이도록 양 끝보다 조금 안쪽으로 잡았다. */
export const JEJU: Point[] = [
  { latitude: 33.19, longitude: 126.2 },
  { latitude: 33.57, longitude: 126.92 },
];

/** 지도에 다 보여야 하는 곳들. 먼저 적은 것부터 보고, 하나도 없으면 제주도다 (F-MAP-01). */
export const focusPoints = (...choices: Point[][]) => choices.find((points) => points.length > 0) ?? JEJU;
