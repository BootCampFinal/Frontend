import Image from "next/image";
import { useState } from "react";
import { useAddPlace } from "@/features/manage-place";
import type { FoundPlace } from "@/features/search-place";
import { WarningBox } from "@/shared/ui";

type Props = { roomId: number; folderId: number; place: FoundPlace; inRoom: boolean; onChanged: () => void };

/** 검색 결과 한 곳. 담기를 한 번 누르면 고른 폴더에 들어간다. `inRoom`은 지금 후보지에 있는 곳이다. */
export function ResultCard({ roomId, folderId, place, inRoom, onChanged }: Props) {
  // 후보지에 있다가 지워지면, 찾을 때 서버가 이미 담은 곳이라고 했어도 다시 담을 수 있다
  const [wasInRoom, setWasInRoom] = useState(inRoom);
  if (inRoom && !wasInRoom) setWasInRoom(true);
  const added = inRoom || (place.alreadyAdded && !wasInRoom);
  const { step, add } = useAddPlace({ roomId, folderId, publicPlaceId: place.publicPlaceId, added, onChanged });
  const done = step === "added";
  const label = done ? "담은 곳" : step === "adding" ? "담는 중…" : "담기";

  return (
    <li className="flex flex-col gap-2.5 rounded-xl border border-line bg-white py-[11px] pr-2.5 pl-3">
      <div className="flex min-h-9 items-center gap-[9px]">
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <p className="truncate text-body font-bold">{place.name}</p>
          {place.address && <p className="truncate text-caption text-ink-soft">{place.address}</p>}
        </div>
        {/* 담은 뒤에도 같은 버튼이라야 초점이 남는다 */}
        <button
          type="button"
          aria-label={`${place.name} ${label}`}
          aria-disabled={label !== "담기"}
          onClick={add}
          className={`flex shrink-0 items-center justify-center font-bold focus-visible:outline-2 focus-visible:outline-navy aria-disabled:cursor-default ${done ? "h-[34px] gap-1 rounded-[9px] bg-good-soft px-2.5 text-caption text-good" : "h-9 cursor-pointer rounded-xl bg-navy-soft px-[18px] text-body text-navy hover:brightness-95"}`}
        >
          {done && <Image src="/images/icons/check.svg" alt="" width={14} height={14} />}
          {label}
        </button>
      </div>
      {step === "failed" && <WarningBox title="담지 못했어요" detail="잠시 뒤에 다시 눌러 주세요." />}
    </li>
  );
}
