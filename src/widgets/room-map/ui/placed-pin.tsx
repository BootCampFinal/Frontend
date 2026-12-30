import type { ComponentProps } from "react";
import type { Tag } from "@/entities/place";
import { NO_DAY_COLOR, tagCodeOf } from "../model/room-pins";
import { DraggablePin } from "./draggable-pin";
import { MapPin } from "./map-pin";
import { PinOverlay } from "./pin-overlay";

type Props = Pick<ComponentProps<typeof DraggablePin>, "on" | "at" | "onMove" | "onDragging"> & { tag?: Tag };

/** 방금 찍은 핀. 끌어서 자리를 맞춘다. */
export function PlacedPin({ tag, ...drag }: Props) {
  const pin = { tagCode: tagCodeOf(tag), color: NO_DAY_COLOR, text: null, label: "찍은 핀" };
  return (
    <PinOverlay on={drag.on} at={drag.at} front>
      <DraggablePin {...drag} left={<MapPin pin={pin} />}>
        <MapPin pin={pin} title="여기" isNew />
      </DraggablePin>
    </PinOverlay>
  );
}
