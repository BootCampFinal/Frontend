import Image from "next/image";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import type { Tag } from "@/entities/place";
import { PinForm } from "@/features/manage-place";
import type { Point } from "../model/map-focus";
import type { OpenMap } from "../model/open-map";
import { MapFilters } from "./map-filters";
import { PlacedPin } from "./placed-pin";
import { MAP_CARD, useMapCard } from "./use-map-card";

type Props = {
  on: OpenMap;
  roomId: number;
  tags: Tag[];
  filters: ComponentProps<typeof MapFilters>;
  /** 「새 태그」를 누르면 보일 태그 창. 만든 태그는 바로 고른다. */
  tagDialog: (on: { onPick: (tagId: number) => void; onClose: () => void }) => ReactNode;
  onAdded: (name: string) => void;
  onStop: () => void;
  onChanged: () => void;
};

/** 지도에 직접 핀 찍기. 그리는 동안에만 지도를 눌러 자리를 고를 수 있고, 치우면 찍던 핀도 사라진다. */
export function PinPlacer({ on, tags, filters, tagDialog, onStop, ...form }: Props) {
  const [at, setAt] = useState<Point>();
  const [taps, setTaps] = useState(0); // 새로 누를 때마다 핀이 다시 떨어진다
  const [dragging, setDragging] = useState(false);
  const [picked, setPicked] = useState<number>();
  const [tagging, setTagging] = useState(false);
  const tag = tags.find(({ id }) => id === picked); // 다른 사람이 그 태그를 지우면 고르지 않은 것으로 본다

  useEffect(
    () =>
      on.onClick((point) => {
        setAt(point);
        setTaps((count) => count + 1);
      }),
    [on],
  );

  return (
    <>
      <MapFilters
        {...filters}
        guide={
          <div className="pointer-events-auto mx-4 mt-3.5 flex min-h-12 items-center gap-2 self-stretch rounded-[13px] bg-white py-1 pr-1.5 pl-[15px] shadow-menu lg:min-h-[52px] lg:gap-3 lg:self-center lg:rounded-[14px] lg:pr-2 lg:pl-[18px]">
            <Image src="/images/icons/pin-plus-navy.svg" alt="" width={19} height={19} className="max-lg:hidden" />
            <p role="status" className="flex-1 text-label font-bold break-keep">
              {at ? (
                <>
                  <span className="max-lg:hidden">지도를 눌러 핀을 찍고, 끌어서 자리를 맞추세요</span>
                  <span className="lg:hidden">핀을 끌어서 자리를 맞추세요</span>
                </>
              ) : (
                "지도를 눌러 핀을 찍고, 끌어서 자리를 맞추세요"
              )}
            </p>
            <button
              type="button"
              onClick={onStop}
              className="flex shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-label font-bold hover:brightness-95 focus-visible:outline-2 focus-visible:outline-navy max-lg:size-10 lg:h-9 lg:bg-tile lg:px-3.5"
            >
              <Image src="/images/icons/close.svg" alt="" width={18} height={18} className="lg:hidden" />
              <span className="max-lg:sr-only">그만두기</span>
            </button>
          </div>
        }
      />
      {at && (
        <>
          <PlacedPin key={taps} on={on} at={at} tag={tag} onMove={setAt} onDragging={setDragging} />
          <PinFormCard {...form} on={on} at={at} tags={tags} tagId={tag?.id} dragging={dragging} onTag={setPicked} onNewTag={() => setTagging(true)} />
          {tagging &&
            tagDialog({
              onPick(tagId) {
                setPicked(tagId);
                setTagging(false);
              },
              onClose: () => setTagging(false),
            })}
        </>
      )}
    </>
  );
}

type CardProps = ComponentProps<typeof PinForm> & { on: OpenMap; dragging: boolean };

function PinFormCard({ on, dragging, ...form }: CardProps) {
  const card = useMapCard(on, form.at);
  return (
    <section
      ref={card}
      tabIndex={-1}
      aria-label="찍은 곳 넣기"
      // 넓은 화면에서는 끄는 동안 카드가 핀을 가리지 않게 숨긴다. 없애면 적던 칸의 초점을 잃는다
      className={`${MAP_CARD} max-h-full overflow-y-auto pt-[31px] pb-[34px] lg:max-h-[calc(100%-24px)] lg:w-[296px] ${dragging ? "lg:pointer-events-none lg:opacity-0" : ""}`}
    >
      <span className="absolute top-[11.5px] left-1/2 h-[5px] w-[38px] -translate-x-1/2 rounded-full bg-line lg:hidden" />
      <PinForm {...form} />
    </section>
  );
}
