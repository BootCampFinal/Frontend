"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { StartAnimation } from "./start-animation";

const NEXT = "/rooms";

/** 첫 주소. 홈을 만들 때까지는 시작 애니메이션이 끝나면 내 회의실로 보낸다. 로그인하지 않았으면 거기서 로그인 화면으로 간다. */
export function HomePage() {
  const router = useRouter();

  useEffect(() => router.prefetch(NEXT), [router]); // 애니메이션이 나오는 동안 미리 받아 둔다

  return (
    <StartAnimation onEnd={() => router.replace(NEXT)}>
      <main className="min-h-dvh bg-page">
        <h1 className="sr-only">미정(美定)</h1>
      </main>
    </StartAnimation>
  );
}
