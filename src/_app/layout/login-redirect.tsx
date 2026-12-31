"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { onAuthRequired } from "@/shared/api";
import { entryPath, isOpenToAll } from "@/shared/lib";

/** 로그인이 풀리면 로그인 화면으로 보내고, 보던 주소를 함께 넘긴다. 홈은 로그인하지 않아도 열린다. layout에 하나만 둔다. */
export function LoginRedirect() {
  const router = useRouter();

  useEffect(
    () =>
      onAuthRequired(() => {
        const { pathname, search, hash } = window.location;
        if (pathname !== "/" && !isOpenToAll(pathname)) router.replace(entryPath("/login", pathname + search + hash));
      }),
    [router],
  );

  return null;
}
