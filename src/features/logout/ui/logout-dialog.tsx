"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError } from "@/shared/api";
import { Dialog, DialogHeader, PrimaryButton, WarningBox } from "@/shared/ui";
import { logout } from "../api/logout";

/** 로그아웃할지 한 번 더 묻는 창. 로그아웃하면 로그인 화면으로 간다 (F-AUTH-03). */
export function LogoutDialog({ onStay }: { onStay: () => void }) {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    setSending(true);
    setFailed(false);
    try {
      await logout();
    } catch (error) {
      // 로그인이 이미 풀렸으면 로그아웃된 것이다
      if (!(error instanceof ApiError && error.code === "AUTH_REQUIRED")) {
        setSending(false);
        setFailed(true);
        return;
      }
    }
    router.replace("/login");
  }

  return (
    <Dialog onClose={onStay} locked={sending} labelledBy="logout-title" sheet className="bg-white sm:w-[460px]">
      <DialogHeader id="logout-title" title="로그아웃할까요?" sheet locked={sending} onClose={onStay} />
      <div className="flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-4 pb-[38px] sm:gap-[18px] sm:px-[31px] sm:pt-[18px] sm:pb-[31px]">
        <p className="text-body break-keep text-ink-soft">회의실은 그대로 있어요. 다시 로그인하면 볼 수 있어요.</p>
        {failed && <WarningBox title="로그아웃하지 못했어요" detail="아직 로그인되어 있어요. 다시 눌러 주세요." />}
        <div className="flex shrink-0 gap-[9px]">
          <PrimaryButton tone="outline" disabled={sending} onClick={onStay} className="h-[52px] flex-1">
            그대로 있기
          </PrimaryButton>
          <PrimaryButton disabled={sending} onClick={leave} className="h-[52px] flex-1">
            {sending ? "로그아웃하는 중…" : "로그아웃"}
          </PrimaryButton>
        </div>
      </div>
    </Dialog>
  );
}
