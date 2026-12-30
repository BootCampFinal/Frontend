/** 우리가 쓰는 만큼만 적은 카카오맵 타입 (https://apis.map.kakao.com/web/documentation) */
export type LatLng = { getLat(): number; getLng(): number };
type LatLngBounds = { extend(point: LatLng): void; getSouthWest(): LatLng; getNorthEast(): LatLng };

export type KakaoMap = {
  getCenter(): LatLng;
  setCenter(center: LatLng): void;
  getLevel(): number;
  setLevel(level: number, options?: { animate: boolean }): void;
  setBounds(bounds: LatLngBounds, top?: number, right?: number, bottom?: number, left?: number): void;
  getBounds(): LatLngBounds;
  relayout(): void;
  panBy(dx: number, dy: number): void;
  getProjection(): {
    containerPointFromCoords(point: LatLng): { x: number; y: number };
    coordsFromContainerPoint(point: { x: number; y: number }): LatLng;
  };
};

export type Overlay = {
  setMap(map: KakaoMap | null): void;
  setPosition(position: LatLng): void;
  setVisible(visible: boolean): void;
  setZIndex(zIndex: number): void;
};

type MapEvent = "zoom_changed" | "bounds_changed" | "idle" | "click";
/** `click`에만 넘어온다. */
type MapClick = { latLng: LatLng };

export type KakaoMaps = {
  load(ready: () => void): void;
  Map: new (box: HTMLElement, options: { center: LatLng; level: number }) => KakaoMap;
  LatLng: new (latitude: number, longitude: number) => LatLng;
  LatLngBounds: new () => LatLngBounds;
  Point: new (x: number, y: number) => { x: number; y: number };
  CustomOverlay: new (options: {
    position: LatLng;
    content: HTMLElement;
    xAnchor: number;
    yAnchor: number;
    clickable: boolean;
  }) => Overlay;
  event: {
    addListener(target: KakaoMap, type: MapEvent, listener: (event: MapClick) => void): void;
    removeListener(target: KakaoMap, type: MapEvent, listener: (event: MapClick) => void): void;
  };
};

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps };
    /** 카카오맵이 옛 이름으로도 남겨 두는 같은 지도 */
    daum?: unknown;
  }
}

/** 답이 없으면 이만큼 기다린 뒤 실패로 본다. */
const PATIENCE = 10_000;

let loading: Promise<KakaoMaps> | undefined;

/** 카카오맵을 한 번만 불러온다. 실패하면 다음에 부를 때 다시 해 본다. */
export function loadKakaoMaps() {
  loading ??= addScript().catch((error: unknown) => {
    loading = undefined;
    throw error;
  });
  return loading;
}

function addScript() {
  return new Promise<KakaoMaps>((resolve, reject) => {
    const key = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
    if (!key) return reject(new Error("NEXT_PUBLIC_KAKAO_MAP_KEY가 없습니다. README의 「카카오맵」을 보세요."));

    const script = document.createElement("script");
    const fail = () => {
      clearTimeout(timer);
      script.onload = script.onerror = null; // 빼도 요청은 이어져서, 뒤늦게 끝나면 새로 받은 지도를 지운다
      script.remove();
      // 받다 만 상태가 남아 있으면 스크립트를 다시 넣어도 이어서 받지 않는다
      delete window.kakao;
      delete window.daum;
      reject(new Error("카카오맵을 불러오지 못했습니다."));
    };
    const timer = setTimeout(fail, PATIENCE);
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?${new URLSearchParams({ appkey: key, autoload: "false" })}`;
    script.onerror = fail;
    script.onload = () => {
      const maps = window.kakao?.maps;
      if (!maps) return fail();
      maps.load(() => {
        clearTimeout(timer);
        resolve(maps);
      });
    };
    document.head.append(script);
  });
}
