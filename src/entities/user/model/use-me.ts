"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/shared/api";
import { fetchMe, type Me } from "../api/fetch-me";

/** 로그인한 나. 로그인하지 않았으면 _app의 LoginRedirect가 로그인 화면으로 보낸다. */
export function useMe() {
  const [me, setMe] = useState<Me>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    fetchMe().then(
      (found) => {
        if (!gone) setMe(found);
      },
      (error) => {
        const loggedOut = error instanceof ApiError && error.code === "AUTH_REQUIRED";
        if (!gone && !loggedOut) setFailed(true);
      },
    );
    return () => {
      gone = true;
    };
  }, [tries]);

  function retry() {
    setFailed(false);
    setTries(tries + 1);
  }

  return { me, setMe, failed, retry };
}
