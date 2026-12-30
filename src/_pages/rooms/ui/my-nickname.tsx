"use client";

import Image from "next/image";
import { useState } from "react";
import { useMe } from "@/entities/user";
import { NicknameDialog } from "@/features/change-nickname";
import { withDirection } from "@/shared/lib";
import { Toast, type ToastContent } from "@/shared/ui";

/** 위쪽 메뉴의 내 닉네임. 누르면 바꿀 수 있다. 불러오지 못한 것은 내 정보 화면에서 알린다. */
export function MyNickname() {
  const { me, setMe } = useMe();
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<ToastContent>();
  if (!me) return null;

  return (
    <>
      <button
        type="button"
        aria-label={`닉네임 바꾸기, 지금은 ${me.nickname}`}
        onClick={() => setEditing(true)}
        className="flex min-h-[30px] min-w-0 cursor-pointer items-center gap-[5px] rounded-lg px-2 py-1 text-left text-label font-bold text-ink-soft transition-colors hover:bg-field focus-visible:outline-2 focus-visible:outline-navy max-sm:min-h-11"
      >
        <span className="min-w-0 break-all">{me.nickname}</span>
        <Image src="/images/icons/pencil.svg" alt="" width={15} height={15} className="shrink-0" />
      </button>
      {editing && (
        <NicknameDialog
          nickname={me.nickname}
          onClose={() => setEditing(false)}
          onChanged={(changed) => {
            setMe(changed);
            setEditing(false);
            setToast({ icon: "pencil-white", text: `닉네임을 ${withDirection(`‘${changed.nickname}’`)} 바꿨어요` });
          }}
        />
      )}
      <Toast toast={toast} onToast={setToast} />
    </>
  );
}
