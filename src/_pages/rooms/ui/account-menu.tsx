"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchMe, type Me } from "@/entities/user";
import { logout } from "@/features/logout";
import { ApiError } from "@/shared/api";

const button =
  "cursor-pointer rounded-lg px-2 py-1 font-bold text-navy hover:underline focus-visible:outline-2 focus-visible:outline-navy disabled:cursor-default disabled:text-ink-faint disabled:no-underline";

/** 내 닉네임과 로그아웃. 로그인하지 않았으면 _app의 LoginRedirect가 로그인 화면으로 보낸다. */
export function AccountMenu() {
  const router = useRouter();
  const [me, setMe] = useState<Me>();
  const [problem, setProblem] = useState("");
  const [tries, setTries] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let gone = false;
    fetchMe().then(
      (found) => {
        if (!gone) setMe(found);
      },
      (error) => {
        const loggedOut = error instanceof ApiError && error.code === "AUTH_REQUIRED";
        if (!gone && !loggedOut) setProblem("내 정보를 불러오지 못했어요.");
      },
    );
    return () => {
      gone = true;
    };
  }, [tries]);

  async function leave() {
    setLeaving(true);
    setProblem("");
    try {
      await logout();
      router.replace("/login");
    } catch {
      setProblem("로그아웃하지 못했어요. 다시 눌러 주세요.");
      setLeaving(false);
    }
  }

  function retry() {
    setProblem("");
    setTries(tries + 1);
  }

  return (
    <div className="flex min-h-8 items-center gap-2 text-label text-ink-soft">
      <p role="alert" className="text-danger empty:hidden">
        {problem}
      </p>
      {me && (
        <>
          <span>{me.nickname}</span>
          <button type="button" onClick={leave} disabled={leaving} className={button}>
            {leaving ? "로그아웃하는 중…" : "로그아웃"}
          </button>
        </>
      )}
      {!me && problem && (
        <button type="button" onClick={retry} className={button}>
          다시 시도
        </button>
      )}
    </div>
  );
}
