"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Folder, Place } from "@/entities/place";
import { withDirection } from "@/shared/lib";
import { Dialog, DialogHeader, PrimaryButton } from "@/shared/ui";

type Props = {
  place: Place;
  folders: Folder[];
  /** 폴더에 담긴 곳의 수 */
  countIn: (folderId: number) => number;
  /** 방금 만든 폴더처럼 처음부터 골라 둘 폴더. 아직 `folders`에 없으면 들어올 때까지 기다린다. */
  first?: number;
  onNewFolder: () => void;
  /** 지금 있는 폴더를 골랐으면 불리지 않고 닫힌다. */
  onMove: (folder: Folder) => void;
  onClose: () => void;
};

/** 후보지를 옮길 폴더를 고르는 창. 열려 있는 동안에만 그린다. */
export function MovePlaceDialog({ place, folders, countIn, first, onNewFolder, onMove, onClose }: Props) {
  const list = useRef<HTMLDivElement>(null);
  const [picked, setPicked] = useState(() => first ?? (folders.find(({ id }) => id !== place.folderId) ?? folders[0])?.id);
  const chosen = folders.find(({ id }) => id === picked); // 다른 사람이 지웠으면 다시 골라야 한다
  const isHere = chosen?.id === place.folderId;

  useEffect(() => list.current?.querySelector<HTMLInputElement>(":checked")?.focus(), []); // 그냥 두면 닫기 버튼에 초점이 간다

  return (
    <Dialog onClose={onClose} labelledBy="move-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="move-title" title="어느 폴더로 옮길까요?" sheet onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-4 px-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pb-[31px]">
        <p className="mt-1 shrink-0 text-label break-words text-ink-soft">{place.name}</p>
        <div
          ref={list}
          role="radiogroup"
          aria-labelledby="move-title"
          className="flex min-h-0 flex-col gap-2 overflow-y-auto max-sm:max-h-[50dvh]"
        >
          {folders.map((folder) => (
            <label
              key={folder.id}
              className="flex h-[75px] shrink-0 cursor-pointer items-center gap-3 rounded-[13px] border border-line px-[15px] outline-navy has-checked:border-[1.5px] has-checked:border-navy has-checked:bg-navy-soft has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
            >
              <input type="radio" name="folder" checked={folder.id === picked} onChange={() => setPicked(folder.id)} className="peer sr-only" />
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink-faint bg-white peer-checked:border-navy peer-checked:bg-navy">
                <span className="size-[9px] rounded-full bg-white" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-body font-bold">{label(folder)}</span>
                <span className="text-caption text-ink-soft">
                  {countIn(folder.id)}곳{folder.id === place.folderId && " · 지금 여기 있어요"}
                </span>
              </span>
            </label>
          ))}
        </div>
        <button
          type="button"
          onClick={onNewFolder}
          className="flex h-[42px] shrink-0 cursor-pointer items-center justify-center gap-[7px] rounded-xl text-body font-bold text-navy hover:bg-navy-soft focus-visible:outline-2 focus-visible:outline-navy"
        >
          <Image src="/images/icons/plus-navy.svg" alt="" width={18} height={18} />
          새 폴더 만들기
        </button>
        <PrimaryButton
          disabled={!chosen}
          onClick={() => {
            if (isHere) onClose();
            else onMove(chosen!);
          }}
          className="h-[52px] w-full"
        >
          <span className="truncate">{!chosen ? "옮기기" : isHere ? `${label(chosen)}에 두기` : `${withDirection(label(chosen))} 옮기기`}</span>
        </PrimaryButton>
      </div>
    </Dialog>
  );
}

/** 기본 폴더의 이름은 「기본」이라 그것만으로는 무엇인지 알기 어렵다. */
const label = ({ name, isDefault }: Folder) => (isDefault ? `${name} 폴더` : name);
