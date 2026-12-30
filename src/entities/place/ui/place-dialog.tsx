"use client";

import type { ReactNode } from "react";
import { Dialog, DialogHeader } from "@/shared/ui";
import type { Folder, Place, Tag } from "../model/types";
import { TagBadge } from "./tag-badge";

type Props = {
  place: Place;
  tag?: Tag;
  folder?: Folder;
  /** 담은 날. 「1일차, 3일차」 */
  days?: string;
  onClose: () => void;
  /** 할 일 버튼들. 보기만 하는 사람에게는 없다. */
  children?: ReactNode;
};

/** 후보지의 주소와 설명까지 보는 창 (F-PLACE-03). 열려 있는 동안에만 그린다. */
export function PlaceDialog({ place, tag, folder, days, onClose, children }: Props) {
  return (
    <Dialog onClose={onClose} labelledBy="detail-title" sheet className="bg-white sm:w-[500px]">
      <DialogHeader id="detail-title" title={place.name} sheet onClose={onClose} />
      <div
        className={`flex min-h-0 flex-col gap-4 px-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pb-[31px] ${place.address ? "pt-1" : "pt-4 sm:pt-[18px]"}`}
      >
        {place.address && <p className="shrink-0 text-label break-words text-ink-soft">{place.address}</p>}
        <div className="flex shrink-0 flex-wrap items-center gap-[7px]">
          {tag && <TagBadge tag={tag} />}
          {days && <Badge>{days}</Badge>}
          {folder && <Badge>{folder.name} 폴더</Badge>}
        </div>
        <div className="flex min-h-0 flex-col gap-1 overflow-y-auto rounded-xl bg-tile px-[15px] py-3.5">
          <p className={`text-body wrap-anywhere whitespace-pre-line ${place.description ? "" : "text-ink-soft"}`}>
            {place.description || "아직 적은 설명이 없어요"}
          </p>
          <p className="text-caption text-ink-soft">{place.createdByNickname} 님이 담았어요</p>
        </div>
        {children}
      </div>
    </Dialog>
  );
}

const Badge = ({ children }: { children: ReactNode }) => (
  <p className="max-w-full truncate rounded-md bg-navy-soft px-[7px] py-[2.3px] text-tag font-bold text-navy">{children}</p>
);
