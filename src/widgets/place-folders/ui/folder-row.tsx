import { useDndContext, useDroppable } from "@dnd-kit/core";
import Image from "next/image";
import type { Folder, Place } from "@/entities/place";
import type { DragCard } from "@/entities/plan-item";
import { FOLDER_ROW, folderAimOf } from "../model/aim-at-folder";

type Props = {
  folders: Folder[];
  /** 모든 후보지. 끄는 카드가 지금 어느 폴더에 있는지 본다. */
  places: Place[];
  /** 고른 폴더. 없으면 전체다. */
  chosen?: Folder;
  editable: boolean;
  onPick: (folderId?: number) => void;
  onRename: (folder: Folder) => void;
  onNew: () => void;
};

/** 폴더 버튼들. 후보지 카드를 끄는 동안에는 놓을 수 있는 폴더를 점선으로 보인다. */
export function FolderRow({ folders, places, chosen, editable, onPick, onRename, onNew }: Props) {
  const { setNodeRef } = useDroppable({ id: FOLDER_ROW });
  const { active, collisions } = useDndContext();
  const card = active?.data.current as DragCard | undefined;
  const held = card && !card.item ? places.find(({ id }) => id === card.placeId) : undefined;
  const aimed = folderAimOf({ collisions })?.folderId;
  // 폴더를 보다가 카드를 들면 「전체」가 폴더에서 빼서 놓을 수 있는 기본 폴더로 바뀐다
  const out = held && chosen ? folders.find(({ isDefault }) => isDefault) : undefined;
  const canDrop = (folder: Folder) => held !== undefined && folder.id !== held.folderId;
  function lookOf(folder: Folder): Look {
    if (canDrop(folder)) return folder.id === aimed ? "aimed" : "open";
    return folder.id === chosen?.id ? "chosen" : "plain";
  }

  return (
    <div ref={setNodeRef} role="group" aria-label="폴더" className="flex shrink-0 flex-wrap items-center gap-[7px] lg:gap-1.5">
      <button
        type="button"
        data-all
        data-folder={out?.id}
        aria-pressed={!chosen}
        onClick={() => onPick(undefined)}
        className={chip(out ? lookOf(out) : chosen ? "plain" : "chosen")}
      >
        {out && <FolderIcon look={lookOf(out)} />}
        {out ? "기본 폴더" : "전체"}
      </button>
      {/* 디자인처럼 기본 폴더는 따로 보이지 않는다. 거기 담은 곳은 전체에서 본다 */}
      {folders.filter(({ isDefault }) => !isDefault).map((folder) => {
        const isChosen = folder.id === chosen?.id;
        return (
          <button
            key={folder.id}
            type="button"
            data-folder={canDrop(folder) ? folder.id : undefined}
            aria-pressed={isChosen}
            title={isChosen && editable ? "한 번 더 누르면 이름을 바꿀 수 있어요" : undefined}
            onClick={() => {
              if (!isChosen) onPick(folder.id);
              else if (editable) onRename(folder);
            }}
            className={chip(lookOf(folder))}
          >
            <FolderIcon look={lookOf(folder)} />
            <span className="truncate">{folder.name}</span>
          </button>
        );
      })}
      {editable && !out && (
        <button
          type="button"
          aria-label="새 폴더 만들기"
          onClick={onNew}
          className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-tile hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:size-8"
        >
          <Image src="/images/icons/plus-soft.svg" alt="" width={15} height={15} />
        </button>
      )}
    </div>
  );
}

/** open은 끄는 카드를 놓을 수 있는 폴더, aimed는 지금 놓으면 들어갈 폴더다. */
type Look = "plain" | "chosen" | "open" | "aimed";

const LOOKS: Record<Look, { button: string; icon: string }> = {
  plain: { button: "bg-tile text-ink-soft hover:brightness-95", icon: "folder" },
  chosen: { button: "bg-navy text-white", icon: "folder-white" },
  open: { button: "border-[1.5px] border-dashed border-ink-faint/50 text-ink-soft", icon: "folder" },
  aimed: { button: "border-[1.5px] border-navy bg-navy-soft text-navy", icon: "folder-navy" },
};

const chip = (look: Look) =>
  `flex h-10 max-w-full min-w-0 cursor-pointer items-center gap-[5px] rounded-full px-[15px] text-label font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy lg:h-8 lg:px-3 lg:text-caption ${LOOKS[look].button}`;

const FolderIcon = ({ look }: { look: Look }) => (
  <Image src={`/images/icons/${LOOKS[look].icon}.svg`} alt="" width={13} height={13} className="size-[15px] shrink-0 lg:size-[13px]" />
);
