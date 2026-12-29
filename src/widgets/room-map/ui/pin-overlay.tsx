import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Point } from "../model/map-focus";
import type { OpenMap } from "../model/open-map";

type Props = { on: OpenMap; at: Point; visible?: boolean; children: ReactNode };

/** 핀의 뾰족한 끝을 지도의 좌표에 맞춘다. 끝은 핀 그림의 (18, 48)이다. */
export function PinOverlay({ on: { maps, map }, at: { latitude, longitude }, visible = true, children }: Props) {
  const [box] = useState(() => document.createElement("div"));

  useEffect(() => {
    const overlay = new maps.CustomOverlay({
      position: new maps.LatLng(latitude, longitude),
      content: box,
      xAnchor: 0.5,
      yAnchor: 0.96,
      zIndex: Math.round((90 - latitude) * 10000), // 남쪽 핀이 북쪽 핀 앞에 온다
    });
    overlay.setMap(map);
    overlay.setVisible(visible);
    return () => overlay.setMap(null);
  }, [maps, map, latitude, longitude, visible, box]);

  return createPortal(children, box);
}
