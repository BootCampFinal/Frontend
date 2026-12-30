import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Overlay } from "../api/load-kakao-maps";
import type { Point } from "../model/map-focus";
import type { OpenMap } from "../model/open-map";

type Props = {
  on: OpenMap;
  at: Point;
  visible?: boolean;
  /** 다른 핀보다 앞에 둔다. */
  front?: boolean;
  children: ReactNode;
};

/** 핀의 뾰족한 끝을 지도의 좌표에 맞춘다. 끝은 핀 그림의 (18, 48)이다. */
export function PinOverlay({ on: { maps, map }, at: { latitude, longitude }, visible = true, front = false, children }: Props) {
  const [box] = useState(() => document.createElement("div"));
  const [first] = useState(() => new maps.LatLng(latitude, longitude));
  const overlay = useRef<Overlay>(undefined);

  useEffect(() => {
    const made = new maps.CustomOverlay({
      position: first,
      content: box,
      xAnchor: 0.5,
      yAnchor: 0.96,
      clickable: true, // 핀을 눌러도 지도를 누른 것으로 치지 않는다
    });
    made.setMap(map);
    overlay.current = made;
    return () => made.setMap(null);
  }, [maps, map, first, box]);

  // 만들 때 함께 넣으면 옮기거나 고를 때마다 핀을 뗐다 붙여 초점과 끌던 것을 잃는다
  useEffect(() => {
    overlay.current?.setPosition(new maps.LatLng(latitude, longitude));
  }, [maps, latitude, longitude]);
  useEffect(() => overlay.current?.setVisible(visible), [map, visible]);
  useEffect(() => {
    overlay.current?.setZIndex(front ? 10_000_000 : Math.round((90 - latitude) * 10_000)); // 남쪽 핀이 북쪽 핀 앞에 온다
  }, [map, latitude, front]);

  return createPortal(children, box);
}
