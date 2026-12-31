"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { safeReturnTo } from "@/shared/lib";
import { fetchMe } from "../api/fetch-me";

/** 이미 로그인한 사람은 로그인, 가입 화면을 건너뛴다. 이 요청으로 첫 저장에 필요한 CSRF 쿠키도 받는다. onSkip은 건너뛸 때 불린다. */
export function SkipIfLoggedIn({ next, onSkip }: { next?: string; onSkip?: () => void }) {
  const router = useRouter();

  useEffect(() => {
    let gone = false;
    fetchMe().then(
      () => {
        if (gone) return;
        router.replace(safeReturnTo(next));
        onSkip?.();
      },
      () => {}, // 로그인하지 않았거나 확인하지 못했으면 화면을 그대로 쓴다
    );
    return () => {
      gone = true;
    };
  }, [router, next, onSkip]);

  return null;
}
