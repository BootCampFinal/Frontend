import type { Spot } from "../api/search-places";

/** 제주도와 우도, 마라도, 추자도. 한계: 장소 자료를 전국으로 늘리면 함께 넓힌다. */
const JEJU = { south: 33.1, north: 34, west: 126.1, east: 127 };
/** 물어보는 창을 그냥 두거나 위치를 못 찾아도 이만큼만 기다린다. */
const PATIENCE = 8_000;

/** 현재 위치를 묻는다. 거절했거나 알 수 없거나 제주 밖이면 null이다. 저장하지 않는다 (F-PLACE-01). */
export const locate = () =>
  new Promise<Spot | null>((resolve) => {
    if (!navigator.geolocation) return resolve(null); // HTTPS가 아니면 없을 수 있다
    const timer = setTimeout(() => resolve(null), PATIENCE);
    const answer = (spot: Spot | null) => {
      clearTimeout(timer);
      resolve(spot);
    };
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        const inside = latitude >= JEJU.south && latitude <= JEJU.north && longitude >= JEJU.west && longitude <= JEJU.east;
        answer(inside ? { latitude, longitude } : null);
      },
      () => answer(null),
      { maximumAge: 60_000, timeout: PATIENCE }, // 글자를 더 적을 때마다 새로 재지 않는다
    );
  });
