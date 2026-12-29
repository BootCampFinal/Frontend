import { Fragment, type KeyboardEvent, type ReactNode } from "react";
import { TagBadge, type Place, type Tag } from "@/entities/place";
import { PlanItemCard, type Day, type DragCard, type PlanItem } from "@/entities/plan-item";
import { dayColor } from "@/shared/lib";
import { GRIP, GripIcon, MenuButton, useGrab, type MenuItem } from "@/shared/ui";
import { Slot } from "./drop-zones";

/** 손잡이에서 키보드로 옮기기. 스페이스로 들고 놓는다. */
export type KeyMove = {
  /** 들고 있는 항목 */
  itemId?: number;
  onLift: (item: PlanItem) => void;
  onStep: (step: -1 | 1) => void;
  onPut: () => void;
  onQuit: () => void;
  /** 다른 곳을 눌러 초점이 떠났다. 옮기지 않고 끝낸다. */
  onLeave: () => void;
};

type Props = {
  day: Day;
  /** 그날에 담은 것. 순서대로. 번호가 0보다 작은 것은 담는 중이다. */
  items: PlanItem[];
  places: Place[];
  tags: Tag[];
  /** 지도에서 핀을 누른 항목 */
  chosenItem?: number;
  /** 이 태그만 보인다. 번호는 그날의 순서 그대로다. */
  tagId?: number;
  /** 끌고 있는 카드를 놓을 자리. `beforeItemId` 앞이고, null이면 맨 끝이다. */
  slot?: { beforeItemId: number | null; draggedId?: number };
  editable: boolean;
  keyMove: KeyMove;
  /** 같은 날의 `beforeItemId` 앞으로 옮긴다. null이면 맨 끝이다. */
  onMove: (itemId: number, beforeItemId: number | null) => void;
  /** 다른 날을 고르러 간다. 여행 날짜를 정하지 않았으면 없다. */
  onLeave?: (itemId: number) => void;
  onEdit: (item: PlanItem) => void;
  onRemove: (item: PlanItem) => void;
};

/** 하루의 일정 카드들. */
export function DayItems(props: Props) {
  const { day, items, places, tags, chosenItem, tagId, slot, editable, keyMove, onMove, onLeave, onEdit, onRemove } = props;
  const saved = items.filter(({ id }) => id > 0);

  /** 누를 수 없는 것은 메뉴에 넣지 않는다. */
  function menuOf(item: PlanItem) {
    const { id } = item;
    const index = saved.indexOf(item);
    const menu: MenuItem[] = [];
    if (index > 0) menu.push({ label: "위로 옮기기", icon: "up-soft", onPick: () => onMove(id, saved[index - 1].id) });
    if (index < saved.length - 1)
      menu.push({ label: "아래로 옮기기", icon: "down-soft", onPick: () => onMove(id, saved[index + 2]?.id ?? null) });
    if (onLeave) menu.push({ label: "다른 날로 옮기기", icon: "calendar-navy", onPick: () => onLeave(id) });
    menu.push({ label: "시각과 메모 적기", icon: "clock-menu", onPick: () => onEdit(item) });
    menu.push({ label: "일정에서 빼기", icon: "minus-danger", danger: true, onPick: () => onRemove(item) });
    return menu;
  }

  // 같은 날에서 옮기면 든 카드 대신 놓을 자리가 보이고, 번호도 놓은 뒤의 것으로 센다
  const rest = slot ? items.filter(({ id }) => id !== slot.draggedId) : items;
  const found = slot ? rest.findIndex(({ id }) => id === slot.beforeItemId) : -1;
  const slotAt = !slot ? undefined : found < 0 ? rest.length : found;
  const slotCard = slotAt !== undefined && (
    <li>
      <Slot height="h-[79px]">{`여기에 놓으면 ${slotAt + 1}번이 돼요`}</Slot>
    </li>
  );

  return (
    <ol className="flex flex-col gap-2">
      {items.map((item) => {
        const { id, placeId } = item;
        const place = places.find((each) => each.id === placeId);
        const index = rest.indexOf(item);
        const order = index + 1 + (slotAt !== undefined && index >= slotAt ? 1 : 0);
        return (
          <Fragment key={id}>
            {index >= 0 && index === slotAt && slotCard}
            {(tagId === undefined || place?.tagId === tagId) && (
              <ItemRow
                item={item}
                order={order}
                color={day === null ? "var(--color-undecided)" : dayColor(day)}
                name={place?.name ?? ""}
                tag={tags.find((each) => each.id === place?.tagId)}
                chosen={id === chosenItem}
                hidden={index < 0}
                editable={editable && id > 0}
                keyMove={keyMove}
                menu={
                  <MenuButton
                    label={`${place?.name} 메뉴`}
                    items={menuOf(item)}
                    side="left"
                    below={20}
                    className="-my-3 -mr-[11px] -ml-2.5 w-10"
                  />
                }
              />
            )}
          </Fragment>
        );
      })}
      {slotAt === rest.length && slotCard}
    </ol>
  );
}

type RowProps = {
  item: PlanItem;
  order: number;
  color: string;
  name: string;
  tag?: Tag;
  chosen: boolean;
  /** 놓을 자리가 대신 보인다. 끄는 동안 카드가 없어지면 손가락을 놓칠 수 있어 숨기기만 한다. */
  hidden: boolean;
  editable: boolean;
  keyMove: KeyMove;
  menu: ReactNode;
};

function ItemRow({ item, order, color, name, tag, chosen, hidden, editable, keyMove, menu }: RowProps) {
  const { id, placeId, startTime, memo } = item;
  const { card, grip, isDragging } = useGrab(`item-${id}`, { placeId, item, order } satisfies DragCard, !editable);
  const moving = keyMove.itemId === id;

  function onKeyDown(event: KeyboardEvent) {
    if (!moving) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") keyMove.onStep(event.key === "ArrowUp" ? -1 : 1);
    else if (event.key === "Escape") keyMove.onQuit();
    else return;
    event.preventDefault();
  }

  return (
    <li
      data-item={id > 0 ? id : undefined}
      hidden={hidden}
      {...card}
      className={`scroll-my-24 ${editable ? "select-none lg:cursor-grab" : ""}`}
    >
      <PlanItemCard
        order={order}
        color={color}
        name={name}
        time={startTime}
        memo={memo}
        look={isDragging ? "left" : moving ? "moving" : chosen ? "chosen" : "plain"}
        grip={
          editable && (
            <button
              type="button"
              {...grip}
              data-grip
              aria-label={`${name} 옮기기`}
              aria-pressed={moving}
              // 스페이스와 엔터로 누른 것만 받는다. 마우스와 손가락은 끌어서 옮긴다
              onClick={({ detail }) => detail === 0 && (moving ? keyMove.onPut() : keyMove.onLift(item))}
              onKeyDown={onKeyDown}
              onBlur={() => moving && keyMove.onLeave()}
              className={`${GRIP} -mr-2.5 w-[34px] rounded-l-xl ${moving ? "outline-none" : "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-navy"}`}
            >
              <GripIcon navy={moving} />
            </button>
          )
        }
        menu={editable && menu}
      >
        {tag && <TagBadge tag={tag} />}
      </PlanItemCard>
    </li>
  );
}
