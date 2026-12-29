"use client";

import { useState } from "react";
import { PrimaryButton, WarningBox } from "@/shared/ui";

/** 회의실에서 나가는 줄. 방장은 나갈 수 없어서 누르면 이유를 알린다 (T-27). */
export function LeaveRow({ mine, onLeave }: { mine: boolean; onLeave: () => void }) {
  const [refused, setRefused] = useState(false);

  return (
    <>
      <div className="h-px shrink-0 bg-line" />
      <section aria-labelledby="leave-row" className="flex shrink-0 items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-col gap-0.5 break-keep">
          <h3 id="leave-row" className="text-label font-bold">
            회의실에서 나가기
          </h3>
          <p className="text-caption text-ink-soft">내 회의실 목록에서 사라져요. 내가 담은 일정은 남아요.</p>
        </div>
        <PrimaryButton tone="danger" onClick={() => (mine ? setRefused(true) : onLeave())} className="h-[46px] sm:h-10">
          나가기
        </PrimaryButton>
      </section>
      {refused && <WarningBox tone="apricot" title="방장은 나갈 수 없습니다" detail="회의실 삭제만 할 수 있습니다." />}
    </>
  );
}
