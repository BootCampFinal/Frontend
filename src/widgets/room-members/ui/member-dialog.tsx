"use client";

import Image from "next/image";
import { useState } from "react";
import type { LinkRole, RoomState } from "@/entities/room";
import { RoleChoices, useChangeRole, type RoleChange } from "@/features/manage-member";
import { Dialog, DialogHeader, PrimaryButton, WarningBox } from "@/shared/ui";

type Props = {
  roomId: number;
  member: RoomState["members"][number];
  online: boolean;
  onChanged: (change: RoleChange) => void;
  onRemove: () => void;
  onClose: () => void;
};

/** 방장이 일행 한 명의 권한을 바꾸거나 내보내는 창. */
export function MemberDialog({ roomId, member, online, onChanged, onRemove, onClose }: Props) {
  const [picked, setPicked] = useState<LinkRole>();
  const { saving, problem, change } = useChangeRole(roomId, onChanged);
  const role = picked ?? (member.role as LinkRole);

  async function save() {
    if (role === member.role || (await change(member.id, role))) onClose();
  }

  return (
    <Dialog onClose={onClose} locked={saving} labelledBy="member-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="member-title" title={`${member.nickname} 님`} sheet locked={saving} onClose={onClose} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pb-[31px]">
        <p className="mt-1 shrink-0 text-label text-ink-soft empty:hidden">{online && "지금 보는 중이에요"}</p>
        <div className={online ? "" : "mt-4"}>
          <RoleChoices labelledBy="member-title" role={role} disabled={saving} onPick={setPicked} />
        </div>
        {problem && <WarningBox title="권한을 바꾸지 못했어요" detail={problem} />}
        <PrimaryButton disabled={saving} onClick={save} className="h-[52px] w-full">
          {saving ? "바꾸는 중…" : "바꾸기"}
        </PrimaryButton>
        <PrimaryButton tone="danger" disabled={saving} onClick={onRemove} className="h-12 w-full">
          <Image src="/images/icons/leave-danger.svg" alt="" width={18} height={18} />
          회의실에서 내보내기
        </PrimaryButton>
      </div>
    </Dialog>
  );
}
