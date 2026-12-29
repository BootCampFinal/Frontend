import type { Schemas } from "@/shared/api";
import { dayColor } from "@/shared/lib";

/** 피그마의 「일차/담지 않음」 */
export const NO_DAY_COLOR = "var(--color-undecided)";

const TAG_CODES = ["SIGHT", "FOOD", "CAFE", "SHOP", "ETC", "CUSTOM"] as const;
export type TagCode = (typeof TAG_CODES)[number];

/** 태그가 없거나 모르는 코드면 기타로 본다. */
export const tagCodeOf = (tag?: { code: string }): TagCode => TAG_CODES.find((code) => code === tag?.code) ?? "ETC";

/** API-11에서 핀을 그리는 데 쓰는 칸만 골랐다. dayNumber가 null이면 날짜 미정 칸이다. */
export type PinSource = {
  tags: Pick<Schemas["TagView"], "id" | "name" | "code">[];
  places: Pick<Schemas["StatePlace"], "id" | "tagId" | "name" | "latitude" | "longitude">[];
  planItems: Pick<Schemas["StatePlanItem"], "id" | "placeId" | "dayNumber" | "position">[];
};

export type RoomPin = {
  placeId: number;
  latitude: number;
  longitude: number;
  tagCode: TagCode;
  color: string;
  /** 하루에만 담았으면 그날의 순서, 여러 날이면 날짜 수, 담지 않은 후보지는 null */
  text: string | null;
  /** 며칠의 몇 번째인지 모두 */
  stops: Stop[];
  /** 화면 읽기 프로그램이 읽는 설명 */
  label: string;
};

/**
 * 후보지마다 핀 하나를 만든다. 색과 번호는 저장된 값이 아니라 일정에서 계산한다 (F-MAP-03).
 * `onlyDay`를 주면 여러 날에 담은 곳도 그날의 색과 순서로 보인다.
 */
export function toRoomPins({ tags, places, planItems }: PinSource, onlyDay?: number): RoomPin[] {
  const tagById = new Map(tags.map((tag) => [tag.id, tag]));
  const stopsByPlace = findStops(planItems);

  return places.map((place) => {
    const tag = tagById.get(place.tagId);
    const stops = stopsByPlace.get(place.id) ?? [];
    const seen = onlyDay === undefined ? stops : stops.filter(({ day }) => day === onlyDay);
    const dayCount = new Set(seen.map((stop) => stop.day)).size;
    const where = stops.map((stop) => `${stop.day}일차 ${stop.order}번째`).join(", ");

    return {
      placeId: place.id,
      latitude: place.latitude,
      longitude: place.longitude,
      tagCode: tagCodeOf(tag),
      color: seen.length ? dayColor(seen[0].day) : NO_DAY_COLOR,
      text: pinText(seen, dayCount),
      stops,
      label: [place.name, tag?.name, where || "후보지"].filter(Boolean).join(", "),
    };
  });
}

export type Stop = { day: number; order: number };

function pinText(stops: Stop[], dayCount: number) {
  if (dayCount > 1) return `${dayCount}일`;
  return stops.length ? String(stops[0].order) : null;
}

/** 후보지마다 며칠의 몇 번째인지. 앞선 날짜와 순서부터 늘어놓는다. */
function findStops(planItems: PinSource["planItems"]) {
  const stopsByPlace = new Map<number, Stop[]>();
  const lastOrder = new Map<number, number>();
  const dated = planItems
    .flatMap((item) => (item.dayNumber === null ? [] : [{ ...item, day: item.dayNumber }]))
    .sort((a, b) => a.day - b.day || a.position - b.position);

  for (const { day, placeId } of dated) {
    const order = (lastOrder.get(day) ?? 0) + 1;
    lastOrder.set(day, order);
    stopsByPlace.set(placeId, [...(stopsByPlace.get(placeId) ?? []), { day, order }]);
  }
  return stopsByPlace;
}
