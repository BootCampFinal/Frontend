import type { Collision, CollisionDetection } from "@dnd-kit/core";
import type { DragCard } from "@/entities/plan-item";

export const FOLDER_ROW = "folder-row";
/** 폴더 줄 위에 있다. 놓을 수 있는 폴더 위면 그 번호가 있다. */
type FolderAim = { folderId?: number };

/** 누르고 있는 곳이 폴더 줄이면 어느 폴더인지 찾는다. 후보지 카드만 폴더에 놓을 수 있다. */
export const aimAtFolder: CollisionDetection = ({ active, droppableContainers, pointerCoordinates }) => {
  const row = droppableContainers.find(({ id }) => id === FOLDER_ROW)?.node.current;
  if (!row || !pointerCoordinates || (active.data.current as DragCard).item) return [];
  const { x, y } = pointerCoordinates;
  const isUnder = (element: Element) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return x >= left && x <= right && y >= top && y <= bottom;
  };
  if (!isUnder(row)) return [];
  const folder = [...row.querySelectorAll<HTMLElement>("[data-folder]")].find(isUnder);
  return [{ id: FOLDER_ROW, data: { folderId: folder && Number(folder.dataset.folder) } satisfies FolderAim }];
};

/** `aimAtFolder`가 찾은 것. 폴더 줄 밖이면 없다. */
export const folderAimOf = ({ collisions }: { collisions: Collision[] | null }) =>
  collisions?.[0]?.id === FOLDER_ROW ? (collisions[0].data as FolderAim) : undefined;
