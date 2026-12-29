import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { TagBadge, type Place, type Tag } from "@/entities/place";
import { dayName, type PlanItem } from "@/entities/plan-item";
import { AddToPlanDialog } from "@/features/add-to-plan";
import { PrimaryButton, type ToastContent } from "@/shared/ui";
import { cardSpot } from "../model/card-spot";
import type { OpenMap } from "../model/open-map";
import type { Stop } from "../model/room-pins";

type Props = {
  on: OpenMap;
  roomId: number;
  place: Place;
  tag?: Tag;
  stops: Stop[];
  dates: string[];
  planItems: PlanItem[];
  editable: boolean;
  onClose: () => void;
  /** 목록에서 이곳을 보러 간다. */
  onShowInList: () => void;
  onToast: (toast?: ToastContent) => void;
  onChanged: () => void;
};

/** 누른 핀의 이름과 설명. 넓은 화면은 핀 옆에, 좁은 화면은 아래에 뜬다. */
export function PinCard(props: Props) {
  const { on, roomId, place, tag, stops, dates, planItems, editable, onClose, onShowInList, onToast, onChanged } = props;
  const card = useRef<HTMLElement>(null);
  const [adding, setAdding] = useState(false);
  const { latitude, longitude } = place;
  // 여러 날에 담았으면 어느 날의 시각인지 알 수 없어 보이지 않는다. 일정에서 본다
  const time = stops.length === 1 && planItems.find(({ placeId, dayNumber }) => placeId === place.id && dayNumber === stops[0].day)?.startTime;

  useLayoutEffect(() => {
    const element = card.current!;
    const follow = () => {
      const { width, height } = element.getBoundingClientRect();
      const { x, y } = cardSpot(on.pointOf({ latitude, longitude }), { width, height }, on.size());
      element.style.setProperty("--x", `${x}px`);
      element.style.setProperty("--y", `${y}px`);
    };
    follow();
    return on.onMove(follow);
  });

  // 아래에 뜬 창이 핀을 가리면 지도를 올린다
  useEffect(() => {
    const element = card.current!;
    element.focus({ preventScroll: true });
    const isSheet = element.offsetWidth >= on.size().width;
    const hidden = on.pointOf({ latitude, longitude }).y + 20 - element.offsetTop;
    if (isSheet && hidden > 0) on.map.panBy(0, hidden);
  }, [on, latitude, longitude]);

  // 한계: 「고치기」는 후보지 고치기 이슈에서 버튼 줄에 넣는다.
  return (
    <>
      <section
        ref={card}
        tabIndex={-1}
        aria-label={`${place.name} 정보`}
        onKeyDown={(event) => {
          if (event.key === "Escape") onClose();
        }}
        className="absolute inset-x-0 bottom-0 z-20 rounded-t-[22px] bg-white px-4 pt-8 pb-8 shadow-dialog outline-none lg:inset-x-auto lg:top-(--y) lg:bottom-auto lg:left-(--x) lg:w-[300px] lg:rounded-2xl lg:p-4 lg:shadow-menu"
      >
        <span className="absolute top-[11.5px] left-1/2 h-[5px] w-[38px] -translate-x-1/2 rounded-full bg-line lg:hidden" />
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 pt-px lg:pt-0">
            <h2 className="text-notice font-bold wrap-anywhere lg:text-panel">{place.name}</h2>
            {place.address && <p className="mt-[3px] text-label text-ink-soft lg:mt-1">{place.address}</p>}
          </div>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-tile hover:brightness-95 focus-visible:outline-2 focus-visible:outline-navy lg:size-[30px] lg:rounded-[9px]"
          >
            <Image src="/images/icons/close.svg" alt="" width={20} height={20} className="lg:size-4" />
          </button>
        </div>
        <div className="mt-[13px] flex flex-wrap items-center gap-[7px] lg:mt-2.5">
          {(stops.length > 0 ? stops.map(({ day, order }) => `${dayName(day)} · ${order}번째`) : ["후보지"]).map((text) => (
            <p key={text} className="rounded-md bg-navy-soft px-[7px] py-[2.3px] text-tag font-bold text-navy">
              {text}
            </p>
          ))}
          {tag && <TagBadge tag={tag} />}
          {time && (
            <p className="flex shrink-0 items-center gap-[3px] text-label text-ink-soft lg:text-caption">
              <Image src="/images/icons/clock-small.svg" alt="" width={14} height={14} className="lg:size-[13px]" />
              {time}
            </p>
          )}
        </div>
        {place.description && (
          <p className="mt-[13px] max-h-32 overflow-y-auto text-body wrap-anywhere whitespace-pre-line lg:mt-2.5 lg:text-label">
            {place.description}
          </p>
        )}
        <div className="mt-7 flex gap-[9px] empty:hidden lg:mt-2.5 lg:gap-2">
          {stops.length > 0 && (
            <PrimaryButton onClick={onShowInList} className="h-13 flex-1 lg:h-11">
              일정에서 보기
            </PrimaryButton>
          )}
          {stops.length === 0 && editable && (
            <PrimaryButton onClick={() => setAdding(true)} className="h-13 flex-1 lg:h-11">
              날짜에 담기
            </PrimaryButton>
          )}
          {/* 넓은 화면은 옆의 후보지 칸에 바로 보인다 */}
          {stops.length === 0 && (
            <button
              type="button"
              onClick={onShowInList}
              className="h-13 cursor-pointer rounded-xl border border-line px-[18px] text-body font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy max-lg:only:flex-1 lg:hidden"
            >
              후보지에서 보기
            </button>
          )}
        </div>
      </section>
      {adding && (
        <AddToPlanDialog
          roomId={roomId}
          place={place}
          dates={dates}
          items={planItems}
          onClose={() => setAdding(false)}
          onAdded={(day) => {
            setAdding(false);
            onToast({ text: `${place.name} · ${dayName(day)}에 담았어요` });
          }}
          onChanged={onChanged}
        />
      )}
    </>
  );
}
