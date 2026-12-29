import { TagBadge, type Place, type Tag } from "@/entities/place";
import { PlanItemCard, type Day, type PlanItem } from "@/entities/plan-item";
import { dayColor } from "@/shared/lib";
import { MenuButton, type MenuItem } from "@/shared/ui";

type Props = {
  day: Day;
  /** 그날에 담은 것. 순서대로 */
  items: PlanItem[];
  places: Place[];
  tags: Tag[];
  /** 지도에서 핀을 누른 항목 */
  chosenItem?: number;
  /** 이 태그만 보인다. 번호는 그날의 순서 그대로다. */
  tagId?: number;
  editable: boolean;
  /** 같은 날의 `beforeItemId` 앞으로 옮긴다. null이면 맨 끝이다. */
  onMove: (itemId: number, beforeItemId: number | null) => void;
  /** 다른 날을 고르러 간다. 여행 날짜를 정하지 않았으면 없다. */
  onLeave?: (itemId: number) => void;
  onEdit: (item: PlanItem) => void;
  onRemove: (item: PlanItem) => void;
};

/** 하루의 일정 카드들. */
export function DayItems({ day, items, places, tags, chosenItem, tagId, editable, onMove, onLeave, onEdit, onRemove }: Props) {
  /** 누를 수 없는 것은 메뉴에 넣지 않는다. */
  function menuOf(item: PlanItem, index: number) {
    const { id } = item;
    const menu: MenuItem[] = [];
    if (index > 0) menu.push({ label: "위로 옮기기", icon: "up-soft", onPick: () => onMove(id, items[index - 1].id) });
    if (index < items.length - 1)
      menu.push({ label: "아래로 옮기기", icon: "down-soft", onPick: () => onMove(id, items[index + 2]?.id ?? null) });
    if (onLeave) menu.push({ label: "다른 날로 옮기기", icon: "calendar-navy", onPick: () => onLeave(id) });
    menu.push({ label: "시각과 메모 적기", icon: "clock-menu", onPick: () => onEdit(item) });
    menu.push({ label: "일정에서 빼기", icon: "minus-danger", danger: true, onPick: () => onRemove(item) });
    return menu;
  }

  return (
    <ol className="flex flex-col gap-2">
      {items.map((item, index) => {
        const { id, placeId, startTime, memo } = item;
        const place = places.find((each) => each.id === placeId);
        if (tagId !== undefined && place?.tagId !== tagId) return null;
        const tag = tags.find((each) => each.id === place?.tagId);
        return (
          <li key={id} data-item={id}>
            <PlanItemCard
              order={index + 1}
              color={day === null ? "var(--color-undecided)" : dayColor(day)}
              name={place?.name ?? ""}
              time={startTime}
              memo={memo}
              chosen={id === chosenItem}
              menu={
                editable && (
                  <MenuButton
                    label={`${place?.name} 메뉴`}
                    items={menuOf(item, index)}
                    side="left"
                    below={20}
                    className="-my-3 -mr-[11px] -ml-2.5 w-10"
                  />
                )
              }
            >
              {tag && <TagBadge tag={tag} />}
            </PlanItemCard>
          </li>
        );
      })}
    </ol>
  );
}
