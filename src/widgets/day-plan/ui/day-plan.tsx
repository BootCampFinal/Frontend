"use client";

import { useDndMonitor } from "@dnd-kit/core";
import Image from "next/image";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Place, Tag } from "@/entities/place";
import {
  DayDialog,
  dayName,
  isMoved,
  itemsOn,
  landing,
  moveItem,
  nextSpot,
  SHOW_ALL,
  type Day,
  type DragCard,
  type PlanFilter,
  type PlanItem,
  type Spot,
} from "@/entities/plan-item";
import { EditPlanItemDialog } from "@/features/edit-plan-item";
import { useMovePlanItem } from "@/features/move-plan-item";
import { useRemovePlanItem } from "@/features/remove-plan-item";
import { createQueue, dayColor, dayText, withObject, type SaveStatus } from "@/shared/lib";
import { PrimaryButton, type ToastContent } from "@/shared/ui";
import { aimOf, type Aim } from "../model/aim-at-plan";
import { filterNote } from "../model/filter-note";
import { DayItems } from "./day-items";
import { DaySection, Slot, UndecidedBar } from "./drop-zones";

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  dates: string[];
  /** 번호가 0보다 작은 것은 담는 중이다. */
  items: PlanItem[];
  places: Place[];
  tags: Tag[];
  day: number;
  /** 골라 보는 날짜와 태그 */
  filter?: PlanFilter;
  /** 지도에서 누른 곳. 값이 바뀔 때마다 그 항목이 보이게 옮긴다. */
  aim?: { placeId: number };
  editable: boolean;
  onPickDay: (day: number) => void;
  /** 여행 날짜를 정하거나 바꾸는 창을 연다. */
  onEditDates?: () => void;
  onToast: (toast?: ToastContent) => void;
  /** 일정을 저장하는 것이 어떻게 됐는지. 렌더마다 바뀌지 않는 함수여야 한다. */
  onSaveStatus: (status: SaveStatus) => void;
  /** 일정을 바꿨다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/**
 * 날짜 칸과 날짜 미정 칸. 기간을 정한 회의실에서는 날짜 미정 칸이 비어 있으면 숨긴다 (F-PLAN-05).
 * 카드를 끌어다 놓을 수 있게 DndContext 안에 그린다.
 */
export function DayPlan(props: Props) {
  const { roomId, version, dates, places, tags, day, filter = SHOW_ALL, aim, editable } = props;
  const { onPickDay, onEditDates, onToast, onSaveStatus, onChanged } = props;
  const list = useRef<HTMLDivElement>(null);
  const firstShown = useRef(day);
  const [leaving, setLeaving] = useState<number>(); // 다른 날로 옮기려고 고른 항목
  const [editing, setEditing] = useState<{ item: PlanItem; name: string }>(); // 시각과 메모를 적는 항목. 열 때의 것
  const [editStatus, setEditStatus] = useState<SaveStatus>("idle");
  const [drag, setDrag] = useState<{ card: DragCard; aim?: Aim }>(); // 마우스나 손가락으로 끌고 있는 카드
  const [lift, setLift] = useState<{ itemId: number; from: Day; spot?: Spot }>(); // 키보드로 옮기고 있는 항목. from은 들 때의 날
  const [inOrder] = useState(createQueue); // 옮기고 빼는 것을 누른 차례대로 저장한다
  const { items: moved, moving, move } = useMovePlanItem({ roomId, items: props.items, version, inOrder, onChanged });
  const { items, removing, remove } = useRemovePlanItem({ roomId, items: moved, version, inOrder, onChanged });
  const latest = useRef(items); // 저장이 끝났을 때 화면에 남아 있는 항목을 알려고 둔다
  useLayoutEffect(() => void (latest.current = items), [items]);

  const saveStatus = editStatus !== "saving" && editStatus !== "failed" && (moving || removing) ? "saving" : editStatus;
  useEffect(() => onSaveStatus(saveStatus), [onSaveStatus, saveStatus]);

  // 여행 중에 열면 오늘 일정부터 보인다. 화면을 그리기 전에 옮겨 튀지 않게 한다
  useLayoutEffect(() => {
    if (firstShown.current > 1) list.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "start" });
  }, []);

  // 여러 날에 담은 곳은 골라 보는 날, 아니면 가장 앞선 날의 항목이다
  const chosenItem = dates
    .flatMap((_, index) => itemsOn(items, index + 1))
    .find(({ placeId, dayNumber }) => placeId === aim?.placeId && (filter.day === "all" || filter.day === dayNumber))?.id;
  const showChosen = useEffectEvent(() =>
    list.current?.querySelector(`[data-item="${chosenItem}"]`)?.scrollIntoView({ block: "nearest" }),
  );
  useEffect(() => {
    if (aim) showChosen();
  }, [aim]);

  /** `done`은 저장한 뒤에 띄울 알림이다. */
  async function save(itemId: number, spot: Spot, done?: string) {
    onToast(undefined);
    const result = await move(itemId, spot);
    if (result === "saved" && done) onToast({ text: done });
    // 그사이 항목을 빼거나 후보지를 지웠으면 다시 할 수 없으므로 알리지 않는다
    if (result === "failed" && latest.current.some(({ id }) => id === itemId)) {
      onToast({ text: "저장하지 못해서 순서를 제자리로 돌렸어요", onRetry: () => save(itemId, spot, done) });
    }
  }

  /** 옮긴 카드가 어디로 갔는지 보이게 하고, 이어서 또 옮길 수 있게 초점도 데려간다. */
  function saveAndFollow(...moved: Parameters<typeof save>) {
    flushSync(() => {
      setLeaving(undefined);
      save(...moved);
    });
    list.current?.querySelector<HTMLElement>(`[data-item="${moved[0]}"] [aria-haspopup]`)?.focus();
  }

  useDndMonitor({
    onDragStart: ({ active }) => setDrag({ card: active.data.current as DragCard }),
    onDragMove: (event) => {
      const aim = aimOf(event);
      setDrag((now) => (now && !isSame(now.aim, aim) ? { ...now, aim } : now));
    },
    onDragCancel: () => setDrag(undefined),
    onDragEnd: (event) => {
      setDrag(undefined);
      const aim = aimOf(event);
      const id = drag?.card.item?.id;
      if (editable && aim && id) saveIfMoved(id, land(id, aim));
    },
  });

  function saveIfMoved(itemId: number, spot: Spot) {
    if (isMoved(items, itemId, spot)) save(itemId, spot);
  }

  /** 다른 날로 가면 카드를 새로 그리므로 초점을 다시 준다. */
  function keepFocus(itemId: number, change: () => void) {
    flushSync(change);
    const card = list.current?.querySelector(`[data-item="${itemId}"]`);
    card?.querySelector<HTMLElement>("[data-grip]")?.focus();
    card?.scrollIntoView({ block: "nearest" });
  }

  /** 묻지 않고 바로 뺀다 (F-PLAN-04). */
  async function takeOut(item: PlanItem) {
    const { id, dayNumber } = item;
    const name = nameOf(item);
    const day = matching(dayNumber); // 숨은 카드로는 초점을 옮길 수 없다
    const index = day.findIndex((each) => each.id === id);
    const next = day[index + 1] ?? day[index - 1];
    const section = list.current?.querySelector(`[data-item="${id}"]`)?.closest("section");
    let done: Promise<boolean>;
    flushSync(() => {
      setEditing(undefined);
      onToast(undefined);
      done = remove(id);
    });
    // 누른 버튼이 사라졌으니 옆 카드로, 남은 카드가 없으면 날 이름으로 초점을 옮긴다
    const beside = section?.isConnected && section.querySelector<HTMLElement>(next ? `[data-item="${next.id}"] [aria-haspopup]` : "h3 button");
    // 태그로 골라 보다가 그날의 마지막을 빼면 날이 통째로 숨는다. 그때는 남은 것 가운데 첫 버튼으로 간다
    (beside || list.current?.querySelector<HTMLElement>("section button"))?.focus();

    // 한계: 「되돌리기」 버튼은 27번 이슈에서 넣는다
    if (await done!) return onToast({ icon: "minus-white", text: `${withObject(name)} ${dayName(dayNumber)}에서 뺐어요. 후보지에는 남아 있어요` });
    onToast({ text: "일정에서 빼지 못했어요", onRetry: () => takeOut(item) });
  }

  /** 화면 읽기 프로그램이 읽을 자리. 「태종대, 1일차 2번」 */
  function whereIs(itemId: number) {
    const item = shown.find(({ id }) => id === itemId)!;
    return `${nameOf(item)}, ${dayName(item.dayNumber)} ${itemsOn(shown, item.dayNumber).indexOf(item) + 1}번`;
  }

  const nameOf = (item: PlanItem) => places.find(({ id }) => id === item.placeId)?.name ?? "";
  const tag = tags.find(({ id }) => id === filter.tagId);
  const isShown = ({ placeId }: PlanItem) => !tag || places.some(({ id, tagId }) => id === placeId && tagId === tag.id);
  const visible = items.filter((item) => item.id > 0 && isShown(item));
  const land = (itemId: number, spot: Spot) => landing(items, visible, itemId, spot);

  // 그사이 다른 일행이 지우거나 다른 날로 옮기면 옮기기도 끝난다
  const lifted = editable ? lift && visible.find(({ id, dayNumber }) => id === lift.itemId && dayNumber === lift.from) : undefined;
  if (lift && !lifted) setLift(undefined);
  const shown = lifted && lift?.spot ? moveItem(items, lifted.id, lift.spot) : items;
  const isLifted = lifted !== undefined;
  useEffect(() => {
    if (!isLifted) return;
    onToast({ text: "↑ ↓ 로 옮기고, 스페이스로 놓아요. 그만두려면 Esc", stays: true });
    return () => onToast(undefined);
  }, [isLifted, onToast]);

  const matching = (day: Day) => itemsOn(shown, day).filter(isShown);
  const undecided = filter.day === "all" || filter.day === null ? matching(null) : [];
  const days = dates.map((_, index) => index + 1).filter((day) => filter.day === "all" || filter.day === day);
  const shownDays = tag ? days.filter((day) => matching(day).length > 0) : days; // 태그로 고르면 빈 날은 숨긴다
  const note = filterNote({ day: filter.day, tag: tag?.name, dayCount: days.length, shownCount: shownDays.length });
  const edited = editing && items.find(({ id }) => id === editing.item.id);
  const { dayNumber: editedDay } = edited ?? editing?.item ?? { dayNumber: null };
  // 보기만 하게 됐어도 저장하지 못한 글이 있으면 창을 닫지 않는다
  const canStay = editable || editStatus === "saving" || editStatus === "failed";
  const left = editable && items.find(({ id }) => id === leaving); // 그사이 지워지면 창도 닫힌다

  const keyMove = {
    itemId: lifted?.id,
    onLift: ({ id, dayNumber }: PlanItem) => setLift({ itemId: id, from: dayNumber }),
    onStep: (step: -1 | 1) => {
      // 들고 나와서 비게 된 날로도 돌아갈 수 있게, 들기 전에 보이던 날로 센다
      const seenDays = days.filter((day) => !tag || visible.some(({ dayNumber }) => dayNumber === day));
      const stops = filter.day === "all" ? [null, ...seenDays] : [filter.day];
      const spot = nextSpot(shown.filter((item) => item.id > 0 && isShown(item)), stops, lift!.itemId, step);
      if (spot) keepFocus(lift!.itemId, () => setLift({ ...lift!, spot: land(lift!.itemId, spot) }));
    },
    onPut: () => {
      setLift(undefined);
      if (lift?.spot) saveIfMoved(lift.itemId, lift.spot);
    },
    onQuit: () => keepFocus(lift!.itemId, () => setLift(undefined)),
    onLeave: () => setLift(undefined),
  };
  const draggedId = drag?.card.item?.id;
  const slotOn = (day: Day) =>
    drag?.aim && !drag.aim.atBottom && drag.aim.dayNumber === day
      ? { beforeItemId: (draggedId ? land(draggedId, drag.aim) : drag.aim).beforeItemId, draggedId }
      : undefined;

  const shared = {
    places,
    tags,
    chosenItem,
    tagId: tag?.id,
    editable,
    keyMove,
    onLeave: dates.length > 0 ? setLeaving : undefined,
    onEdit: (item: PlanItem) => setEditing({ item, name: nameOf(item) }),
    onRemove: takeOut,
  };

  return (
    <>
      <p aria-live="assertive" className="sr-only">
        {lifted && whereIs(lifted.id)}
      </p>
      <div ref={list} data-plan-column className="flex h-full flex-col gap-3.5 overflow-y-auto px-4 pt-[18px] pb-10">
        <div className="flex min-h-[34px] shrink-0 items-center justify-between max-lg:sr-only">
          <h2 id="plan-title" className="text-panel font-bold">
            일정
          </h2>
          {editable && onEditDates && (
            <button
              type="button"
              aria-label={dates.length === 0 ? "여행 날짜 정하기" : "여행 날짜 바꾸기"}
              onClick={onEditDates}
              className="flex h-[34px] cursor-pointer items-center gap-[5px] rounded-[9px] px-2.5 text-label font-bold text-navy hover:bg-navy-soft focus-visible:outline-2 focus-visible:outline-navy max-lg:hidden"
            >
              <Image src="/images/icons/calendar-navy.svg" alt="" width={16} height={16} />
              날짜
            </button>
          )}
        </div>
        {dates.length === 0 && (
          <div className="flex shrink-0 flex-col gap-2.5 rounded-[13px] bg-navy-soft p-[15px]">
            <p className="text-label font-bold text-navy">여행 날짜를 정하면 날짜 칸이 생겨요</p>
            {editable && onEditDates && (
              <PrimaryButton onClick={onEditDates} className="h-11 w-full">
                <Image src="/images/icons/calendar-white.svg" alt="" width={18} height={18} />
                날짜 정하기
              </PrimaryButton>
            )}
          </div>
        )}
        {((dates.length === 0 && !tag) || undecided.length > 0) && (
          <DaySection day={null} className="flex flex-col gap-1.5">
            <h3 className="flex h-[34px] items-center gap-2 text-card font-bold">
              <Dot color="var(--color-undecided)" />
              날짜 미정
              {undecided.length > 0 && (
                <span className="text-label font-normal text-ink-soft">
                  {dates.length > 0 ? `${undecided.length}곳 남았어요` : "날짜를 정하면 옮겨 주세요"}
                </span>
              )}
            </h3>
            {undecided.length === 0 ? (
              <EmptyBox aimed={slotOn(null) !== undefined}>언제 갈지 못 정한 곳은 여기에</EmptyBox>
            ) : (
              <DayItems
                {...shared}
                day={null}
                items={itemsOn(shown, null)}
                slot={slotOn(null)}
                onMove={(itemId, beforeItemId) => saveAndFollow(itemId, { dayNumber: null, beforeItemId })}
              />
            )}
          </DaySection>
        )}
        {shownDays.map((number) => {
          const chosen = number === day;
          const here = itemsOn(shown, number);
          return (
            <DaySection
              key={number}
              day={number}
              className={`-mx-2 -mt-1.5 -mb-2 flex flex-col gap-1.5 rounded-[14px] px-2 pt-1.5 pb-2 ${chosen ? "bg-navy-soft" : ""}`}
            >
              <h3>
                <button
                  type="button"
                  aria-pressed={chosen}
                  onClick={() => onPickDay(number)}
                  className="flex h-[34px] w-full cursor-pointer scroll-mt-4 items-center gap-2 rounded-lg text-card font-bold focus-visible:outline-2 focus-visible:outline-navy"
                >
                  <Dot color={dayColor(number)} />
                  {dayName(number)} <span className="text-label font-normal text-ink-soft">{dayText(dates[number - 1])}</span>
                </button>
              </h3>
              {here.length === 0 ? (
                <EmptyBox aimed={slotOn(number) !== undefined}>아직 담은 곳이 없어요</EmptyBox>
              ) : (
                <DayItems
                  {...shared}
                  day={number}
                  items={here}
                  slot={slotOn(number)}
                  onMove={(itemId, beforeItemId) => saveAndFollow(itemId, { dayNumber: number, beforeItemId })}
                />
              )}
            </DaySection>
          );
        })}

        {note && <p className="text-caption text-ink-soft">{note}</p>}
        {drag && dates.length > 0 && <div className="h-12 shrink-0" />}

        {editing && canStay && (
          <EditPlanItemDialog
            key={editing.item.id}
            roomId={roomId}
            version={version}
            item={edited ?? editing.item}
            name={editing.name}
            when={editedDay === null || !dates[editedDay - 1] ? dayName(editedDay) : `${dayName(editedDay)} · ${dayText(dates[editedDay - 1])}`}
            gone={!edited}
            onStatus={setEditStatus}
            onChanged={onChanged}
            onRemove={() => takeOut(edited ?? editing.item)}
            onClose={() => setEditing(undefined)}
          />
        )}
        {left && (
          <DayDialog
            title="어느 날로 옮길까요?"
            detail={nameOf(left)}
            dates={dates}
            items={items}
            without={left.dayNumber}
            action={(day) => `${to(day)} 옮기기`}
            onPick={(day) =>
              saveAndFollow(left.id, { dayNumber: day, beforeItemId: null }, `${nameOf(left)} · ${dayName(day)}${to(day)} 옮겼어요`)
            }
            onClose={() => setLeaving(undefined)}
          />
        )}
      </div>
      {drag && dates.length > 0 && <UndecidedBar aimed={drag.aim?.atBottom === true} />}
    </>
  );
}

/** 「2일차로」, 「날짜 미정으로」 */
const to = (day: Day) => (day === null ? "으로" : "로");

const Dot = ({ color }: { color: string }) => (
  <span className="size-3 shrink-0 rounded-md" style={{ backgroundColor: color }} />
);

const isSame = (a?: Aim, b?: Aim) =>
  a?.dayNumber === b?.dayNumber && a?.beforeItemId === b?.beforeItemId && a?.atBottom === b?.atBottom;

/** 비어 있는 날. `aimed`면 끌고 있는 카드를 놓을 자리가 된다. */
const EmptyBox = ({ aimed, children }: { aimed: boolean; children: ReactNode }) =>
  aimed ? (
    <Slot height="h-[74px]">여기에 놓으면 1번이 돼요</Slot>
  ) : (
    <p className="flex h-[74px] items-center justify-center rounded-xl border border-dashed border-ink-faint/50 bg-white text-label text-ink-soft">
      {children}
    </p>
  );
