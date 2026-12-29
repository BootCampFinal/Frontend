"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { Place, Tag } from "@/entities/place";
import { DayDialog, dayName, itemsOn, SHOW_ALL, type Day, type PlanFilter, type PlanItem, type Spot } from "@/entities/plan-item";
import { EditPlanItemDialog } from "@/features/edit-plan-item";
import { useMovePlanItem } from "@/features/move-plan-item";
import { useRemovePlanItem } from "@/features/remove-plan-item";
import { createQueue, dayColor, dayText, withObject, type SaveStatus } from "@/shared/lib";
import type { ToastContent } from "@/shared/ui";
import { DayItems } from "./day-items";
import { filterNote } from "../model/filter-note";

type Props = {
  roomId: number;
  /** 회의실 상태의 버전 */
  version: number;
  dates: string[];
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
  onToast: (toast?: ToastContent) => void;
  /** 일정을 저장하는 것이 어떻게 됐는지. 렌더마다 바뀌지 않는 함수여야 한다. */
  onSaveStatus: (status: SaveStatus) => void;
  /** 일정을 바꿨다. 회의실 상태를 다시 받아야 한다. */
  onChanged: () => void;
};

/** 날짜 칸과 날짜 미정 칸. 기간을 정한 회의실에서는 날짜 미정 칸이 비어 있으면 숨긴다 (F-PLAN-05). */
export function DayPlan(props: Props) {
  const { roomId, version, dates, places, tags, day, filter = SHOW_ALL, aim, editable } = props;
  const { onPickDay, onToast, onSaveStatus, onChanged } = props;
  const list = useRef<HTMLDivElement>(null);
  const firstShown = useRef(day);
  const [leaving, setLeaving] = useState<number>(); // 다른 날로 옮기려고 고른 항목
  const [editing, setEditing] = useState<{ item: PlanItem; name: string }>(); // 시각과 메모를 적는 항목. 열 때의 것
  const [editStatus, setEditStatus] = useState<SaveStatus>("idle");
  const [inOrder] = useState(createQueue); // 옮기고 빼는 것을 누른 차례대로 저장한다
  const removed = useRef(new Set<number>());
  const { items: moved, moving, move } = useMovePlanItem({ roomId, items: props.items, version, inOrder, onChanged });
  const { items, removing, remove } = useRemovePlanItem({ roomId, items: moved, version, inOrder, onChanged });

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
    if (result === "failed" && !removed.current.has(itemId)) {
      onToast({ text: "저장하지 못해서 순서를 제자리로 돌렸어요", onRetry: () => save(itemId, spot, done) });
    }
  }

  /** 옮긴 카드가 어디로 갔는지 보이게 하고, 이어서 또 옮길 수 있게 초점도 데려간다. */
  function saveAndFollow(...moved: Parameters<typeof save>) {
    flushSync(() => {
      setLeaving(undefined);
      save(...moved);
    });
    list.current?.querySelector<HTMLElement>(`[data-item="${moved[0]}"] button`)?.focus();
  }

  /** 묻지 않고 바로 뺀다 (F-PLAN-04). */
  async function takeOut(item: PlanItem) {
    const { id, dayNumber } = item;
    const name = nameOf(item);
    const day = matching(dayNumber); // 숨은 카드로는 초점을 옮길 수 없다
    const index = day.findIndex((each) => each.id === id);
    const next = day[index + 1] ?? day[index - 1];
    const section = list.current?.querySelector(`[data-item="${id}"]`)?.closest("section");
    removed.current.add(id);
    let done: Promise<boolean>;
    flushSync(() => {
      setEditing(undefined);
      onToast(undefined);
      done = remove(id);
    });
    // 누른 버튼이 사라졌으니 옆 카드로, 남은 카드가 없으면 날 이름으로 초점을 옮긴다
    const beside = section?.isConnected && section.querySelector<HTMLElement>(next ? `[data-item="${next.id}"] button` : "h3 button");
    // 태그로 골라 보다가 그날의 마지막을 빼면 날이 통째로 숨는다. 그때는 남은 것 가운데 첫 버튼으로 간다
    (beside || list.current?.querySelector<HTMLElement>("section button"))?.focus();

    // 한계: 「되돌리기」 버튼은 27번 이슈에서 넣는다
    if (await done!) return onToast({ icon: "minus-white", text: `${withObject(name)} ${dayName(dayNumber)}에서 뺐어요. 후보지에는 남아 있어요` });
    removed.current.delete(id);
    onToast({ text: "일정에서 빼지 못했어요", onRetry: () => takeOut(item) });
  }

  const nameOf = (item: PlanItem) => places.find(({ id }) => id === item.placeId)?.name ?? "";
  const tag = tags.find(({ id }) => id === filter.tagId);
  const matching = (day: Day) =>
    itemsOn(items, day).filter(({ placeId }) => !tag || places.some(({ id, tagId }) => id === placeId && tagId === tag.id));
  const undecided = filter.day === "all" || filter.day === null ? matching(null) : [];
  const days = dates.map((_, index) => index + 1).filter((day) => filter.day === "all" || filter.day === day);
  const shownDays = tag ? days.filter((day) => matching(day).length > 0) : days; // 태그로 고르면 빈 날은 숨긴다
  const note = filterNote({ day: filter.day, tag: tag?.name, dayCount: days.length, shownCount: shownDays.length });
  const edited = editing && items.find(({ id }) => id === editing.item.id);
  const { dayNumber: editedDay } = edited ?? editing?.item ?? { dayNumber: null };
  // 보기만 하게 됐어도 저장하지 못한 글이 있으면 창을 닫지 않는다
  const canStay = editable || editStatus === "saving" || editStatus === "failed";
  const left = editable && items.find(({ id }) => id === leaving); // 그사이 지워지면 창도 닫힌다

  const shared = {
    places,
    tags,
    chosenItem,
    tagId: tag?.id,
    editable,
    onLeave: dates.length > 0 ? setLeaving : undefined,
    onEdit: (item: PlanItem) => setEditing({ item, name: nameOf(item) }),
    onRemove: takeOut,
  };

  return (
    <div ref={list} className="flex flex-col gap-3.5">
      {dates.length === 0 && (
        <p className="rounded-[13px] bg-navy-soft p-[15px] text-label font-bold text-navy">
          여행 날짜를 정하면 날짜 칸이 생겨요
        </p>
      )}
      {((dates.length === 0 && !tag) || undecided.length > 0) && (
        <section aria-label="날짜 미정" className="flex flex-col gap-1.5">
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
            <EmptyBox>언제 갈지 못 정한 곳은 여기에</EmptyBox>
          ) : (
            <DayItems
              {...shared}
              day={null}
              items={itemsOn(items, null)}
              onMove={(itemId, beforeItemId) => saveAndFollow(itemId, { dayNumber: null, beforeItemId })}
            />
          )}
        </section>
      )}
      {shownDays.map((number) => {
        const chosen = number === day;
        const here = itemsOn(items, number);
        return (
          <section
            key={number}
            aria-label={dayName(number)}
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
              <EmptyBox>아직 담은 곳이 없어요</EmptyBox>
            ) : (
              <DayItems
                {...shared}
                day={number}
                items={here}
                onMove={(itemId, beforeItemId) => saveAndFollow(itemId, { dayNumber: number, beforeItemId })}
              />
            )}
          </section>
        );
      })}

      {note && <p className="text-caption text-ink-soft">{note}</p>}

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
  );
}

/** 「2일차로」, 「날짜 미정으로」 */
const to = (day: Day) => (day === null ? "으로" : "로");

const Dot = ({ color }: { color: string }) => (
  <span className="size-3 shrink-0 rounded-md" style={{ backgroundColor: color }} />
);

const EmptyBox = ({ children }: { children: ReactNode }) => (
  <p className="flex h-[74px] items-center justify-center rounded-xl border border-dashed border-ink-faint/50 bg-white text-label text-ink-soft">
    {children}
  </p>
);
