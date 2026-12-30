"use client";

import Image from "next/image";
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type ComponentProps, type Ref } from "react";
import type { Place, Tag } from "@/entities/place";
import { isShown, type PlanFilter, type PlanItem } from "@/entities/plan-item";
import type { Area, FoundPlace } from "@/features/search-place";
import type { ToastContent } from "@/shared/ui";
import { loadKakaoMaps } from "../api/load-kakao-maps";
import { focusPoints, type Point } from "../model/map-focus";
import { openMap, type OpenMap } from "../model/open-map";
import { NO_DAY_COLOR, toRoomPins } from "../model/room-pins";
import { DraggablePin } from "./draggable-pin";
import { MapFailed } from "./map-failed";
import { MapFilters } from "./map-filters";
import { MapPin } from "./map-pin";
import { PinCard } from "./pin-card";
import { PinOverlay } from "./pin-overlay";
import { PinPlacer } from "./pin-placer";
import { SearchHereButton } from "./search-here-button";
import { ZoomButtons } from "./zoom-buttons";

/** 화면이 지도에 물어보는 것. 지도를 펴기 전이면 범위가 없다. */
export type RoomMapHandle = { searchArea: () => Area | undefined };

type Props = {
  ref?: Ref<RoomMapHandle>;
  roomId: number;
  tags: Tag[];
  places: Place[];
  planItems: PlanItem[];
  dates: string[];
  /** 고른 일차. 지도는 그날 담은 곳들에 맞춰 열린다. */
  day: number;
  /** 장소 찾기의 결과. 있는 동안에는 이 곳들만 보인다. */
  found: FoundPlace[];
  /** 장소 찾기가 열려 있다. 결과가 없어져도 지도는 보던 자리에 둔다. */
  searching: boolean;
  filter: PlanFilter;
  /** 핀을 누른 후보지 */
  chosen?: number;
  editable: boolean;
  /** 직접 핀을 찍는 중이다. */
  pinning: boolean;
  tagDialog: ComponentProps<typeof PinPlacer>["tagDialog"];
  onFilter: (filter: PlanFilter) => void;
  /** 핀을 눌렀다. 카드를 닫으면 값이 없다. */
  onChoose: (placeId?: number) => void;
  onEdit: (place: Place) => void;
  /** 핀을 끌어다 놓았다. 부르자마자 `places`에서 자리가 바뀌어야 한다. */
  onMovePin: (place: Place, to: Point) => void;
  onShowInList: () => void;
  /** 옮긴 지도에서 다시 찾는다. 결과가 지도에 따라 달라질 때만 있다. */
  onSearchHere?: (area: Area) => void;
  /** 찍은 곳을 후보지에 넣었다. */
  onPinned: (name: string) => void;
  onStopPin: () => void;
  onToast: (toast?: ToastContent) => void;
  onChanged: () => void;
};

/** 담은 곳과 검색 결과를 핀으로 보여 주는 지도. 감싸는 칸을 가득 채운다. */
export function RoomMap(props: Props) {
  const { ref, tags, places, planItems, dates, day, found, searching, filter, chosen, pinning, tagDialog } = props;
  const { onFilter, onChoose, onMovePin, onSearchHere, onPinned, onStopPin, ...card } = props;
  const box = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<OpenMap>();
  const [tries, setTries] = useState({ count: 1, failed: false }); // 지도를 불러와 본 횟수
  const [dragging, setDragging] = useState(false); // 누른 핀을 끄는 중
  const [first] = useState(() => new Set(places.map(({ id }) => id))); // 처음부터 있던 핀은 떨어지지 않는다
  const last = useRef({ filter, pinning, searching, found });
  useImperativeHandle(ref, () => ({ searchArea: () => map?.searchArea() }), [map]);

  useEffect(() => {
    let gone = false;
    let opened: OpenMap | undefined;
    loadKakaoMaps()
      .then((maps) => {
        if (gone) return;
        opened = openMap(maps, box.current!);
        setMap(opened);
      })
      .catch(() => {
        if (gone) return;
        box.current!.replaceChildren(); // 그리다 만 지도
        setTries(({ count }) => ({ count, failed: true }));
      });
    return () => {
      gone = true;
      opened?.close();
    };
  }, [tries.count]);

  const foundIds = new Set<number | null>(found.map(({ publicPlaceId }) => publicPlaceId));
  const isVisible = (place: Place) =>
    found.length > 0 ? foundIds.has(place.publicPlaceId) : isShown(filter, place, planItems);

  // 다른 사람이 무엇을 담아도 보던 자리는 그대로 둔다. 날짜나 조건, 검색 결과가 바뀔 때만 옮긴다
  const focus = useEffectEvent(() => {
    const before = last.current;
    last.current = { filter, pinning, searching, found };
    const filtered = before.filter !== filter;
    // 핀 찍기를 시작하고 끝낼 때 조건이 풀려도 보던 자리에 둔다
    if (before.pinning !== pinning) return;
    if (found.length > 0) return map?.reveal(found);
    // 찾기를 열거나 검색어를 지웠을 뿐이면 그대로 둔다. 거기서 이어서 찾는다
    if (searching && (!before.searching || before.found !== found)) return;
    const shown = places.filter(isVisible);
    if (filtered && shown.length === 0) return;
    const ofDay = places.filter((place) => isShown({ ...filter, day }, place, planItems));
    map?.show(focusPoints(filtered ? [] : ofDay, shown, places));
  });
  useEffect(() => focus(), [map, day, filter, found, searching, pinning]);

  const clearChosen = useEffectEvent(() => onChoose(undefined));
  useEffect(() => {
    if (!map) return;
    const listener = () => clearChosen();
    map.maps.event.addListener(map.map, "click", listener);
    return () => map.maps.event.removeListener(map.map, "click", listener);
  }, [map]);

  const pins = toRoomPins({ tags, places, planItems }, typeof filter.day === "number" ? filter.day : undefined);
  const added = new Set(places.map(({ publicPlaceId }) => publicPlaceId));
  const usedTags = tags.filter(({ id }) => id === filter.tagId || places.some(({ tagId }) => tagId === id));
  const filters = { dayCount: dates.length, tags: usedTags, filter, onFilter };
  const chosenPlace = places.find((place) => place.id === chosen && isVisible(place)); // 그사이 지워지면 카드도 닫힌다

  function closeCard() {
    onChoose(undefined);
    box.current?.querySelector<HTMLElement>(`[data-pin="${chosen}"] button`)?.focus();
  }

  return (
    <div className="relative isolate size-full overflow-hidden">
      <div ref={box} className="size-full" />
      {map && (
        <>
          {pins.map((pin, index) => (
            <PinOverlay
              key={pin.placeId}
              on={map}
              at={pin}
              visible={isVisible(places[index])}
              front={pin.placeId === chosenPlace?.id}
            >
              <div data-pin={pin.placeId}>
                {/* 누른 핀만 끌린다. 지도를 옮기려다 핀이 움직이면 안 된다 */}
                <DraggablePin
                  on={map}
                  at={pin}
                  disabled={!card.editable || pinning || pin.placeId !== chosenPlace?.id}
                  left={
                    <div className="origin-[50%_96%] scale-140">
                      <MapPin pin={pin} />
                    </div>
                  }
                  onMove={(to) => onMovePin(places[index], to)}
                  onDragging={setDragging}
                >
                  <MapPin
                    pin={pin}
                    index={index}
                    isNew={!first.has(pin.placeId)}
                    title={pin.placeId === chosenPlace?.id ? chosenPlace.name : undefined}
                    onPick={() => {
                      if (!pinning) onChoose(pin.placeId);
                    }}
                  />
                </DraggablePin>
              </div>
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
          {pinning ? (
            <PinPlacer
              on={map}
              roomId={card.roomId}
              tags={tags}
              filters={filters}
              tagDialog={tagDialog}
              onAdded={onPinned}
              onStop={onStopPin}
              onChanged={card.onChanged}
            />
          ) : (
            <MapFilters {...filters}>
              {onSearchHere && found.length > 0 && <SearchHereButton on={map} onSearch={onSearchHere} />}
            </MapFilters>
          )}
          <ZoomButtons on={map} />
          {chosenPlace && (
            <PinCard
              key={chosenPlace.id}
              {...card}
              on={map}
              place={chosenPlace}
              tag={tags.find(({ id }) => id === chosenPlace.tagId)}
              stops={pins.find(({ placeId }) => placeId === chosenPlace.id)!.stops}
              dates={dates}
              planItems={planItems}
              dragging={dragging}
              onClose={closeCard}
            />
          )}
        </>
      )}
      {!map && tries.failed && (
        <MapFailed editable={card.editable} onRetry={() => setTries(({ count }) => ({ count: count + 1, failed: false }))} />
      )}
      {!map && !tries.failed && (
        <div role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-map">
          <Image src="/images/coral-map.svg" alt="" width={106} height={137} />
          <p className="text-body font-bold">지도를 펴고 있어요</p>
        </div>
      )}
    </div>
  );
}
