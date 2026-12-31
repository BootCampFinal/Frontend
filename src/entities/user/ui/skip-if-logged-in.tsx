"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { safeReturnTo } from "@/shared/lib";
import { fetchMe } from "../api/fetch-me";

/** 이미 로그인한 사람은 로그인, 가입 화면을 건너뛴다. 이 요청으로 첫 저장에 필요한 CSRF 쿠키도 받는다. */
export function SkipIfLoggedIn({ next }: { next?: string }) {
  const router = useRouter();

  useEffect(() => {
    let gone = false;
    fetchMe().then(
      () => {
        if (!gone) router.replace(safeReturnTo(next));
      },
      () => {}, // 로그인하지 않았거나 확인하지 못했으면 화면을 그대로 쓴다
    );
    return () => {
      gone = true;
    };
  }, [router, next]);

  return null;
}
