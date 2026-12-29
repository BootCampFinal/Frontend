"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Schemas } from "@/shared/api";
import { loadKakaoMaps } from "../api/load-kakao-maps";
import { focusPoints } from "../model/map-focus";
import { openMap, type OpenMap } from "../model/open-map";
import { NO_DAY_COLOR, toRoomPins, type PinSource } from "../model/room-pins";
import { MapPin } from "./map-pin";
import { PinOverlay } from "./pin-overlay";
import { ZoomButtons } from "./zoom-buttons";

type Props = Omit<PinSource, "places"> & {
  places: (PinSource["places"][number] & Pick<Schemas["StatePlace"], "publicPlaceId">)[];
  /** 고른 일차. 지도는 그날 담은 곳들에 맞춰 열린다. */
  day: number;
  /** 장소 찾기의 결과. 있는 동안에는 이 곳들만 보인다. */
  found: Schemas["SearchedPlaceView"][];
};

/** 담은 곳과 검색 결과를 핀으로 보여 주는 지도. 감싸는 칸을 가득 채운다. */
export function RoomMap({ tags, places, planItems, day, found }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<OpenMap>();
  const [failed, setFailed] = useState(false);
  const [first] = useState(() => new Set(places.map(({ id }) => id))); // 처음부터 있던 핀은 떨어지지 않는다

  useEffect(() => {
    let gone = false;
    let opened: OpenMap | undefined;
    loadKakaoMaps().then(
      (maps) => {
        if (gone) return;
        opened = openMap(maps, box.current!);
        setMap(opened);
      },
      () => {
        if (!gone) setFailed(true);
      },
    );
    return () => {
      gone = true;
      opened?.close();
    };
  }, []);

  // 다른 사람이 무엇을 담아도 보던 자리는 그대로 둔다. 날짜나 검색 결과가 바뀔 때만 옮긴다
  const focus = useEffectEvent(() => map?.show(focusPoints({ places, planItems, day, found })));
  useEffect(() => focus(), [map, day, found]);

  const pins = toRoomPins({ tags, places, planItems });
  const added = new Set(places.map(({ publicPlaceId }) => publicPlaceId));
  const foundIds = new Set<number | null>(found.map(({ publicPlaceId }) => publicPlaceId));

  return (
    <div className="relative isolate size-full">
      <div ref={box} className="size-full" />
      {map && (
        <>
          {pins.map((pin, index) => (
            <PinOverlay
              key={pin.placeId}
              on={map}
              at={pin}
              visible={found.length === 0 || foundIds.has(places[index].publicPlaceId)}
            >
              <MapPin pin={pin} index={index} isNew={!first.has(pin.placeId)} />
            </PinOverlay>
          ))}
          {found
            .filter(({ publicPlaceId }) => !added.has(publicPlaceId))
            .map((place, index) => (
              <PinOverlay key={`found-${place.publicPlaceId}`} on={map} at={place}>
                {/* 검색 결과에는 태그가 없어 기타 그림을 쓴다 */}
                <MapPin
                  pin={{ tagCode: "ETC", color: NO_DAY_COLOR, text: null, label: `${place.name}, 검색 결과` }}
                  index={index}
                />
              </PinOverlay>
            ))}
          <ZoomButtons on={map} />
        </>
      )}
      {!map && (
        // 한계: 다시 불러오는 버튼은 42번 이슈에서 넣는다.
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-map">
          <Image src="/images/coral-map.svg" alt="" width={106} height={137} />
          <p className="text-body font-bold">{failed ? "지도를 불러오지 못했어요" : "지도를 펴고 있어요"}</p>
        </div>
      )}
    </div>
  );
}
