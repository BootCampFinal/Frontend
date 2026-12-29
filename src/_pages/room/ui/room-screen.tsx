"use client";

import { useEffect, useState } from "react";
import { fetchRoomState, type RoomState } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { RoomLoadFailed, RoomNotFound } from "./notices";
import { OpenRoom } from "./open-room";
import { RoomLoading } from "./room-loading";

/** 회의실 화면(S-04). 회의실 상태(API-11)를 여기서 받아 각 기능에 넘긴다. */
export function RoomScreen({ roomId }: { roomId: number }) {
  const [state, setState] = useState<RoomState>();
  const [problem, setProblem] = useState<"closed" | "failed">();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    fetchRoomState(roomId).then(
      (found) => {
        if (!gone) setState(found);
      },
      (error) => {
        const code = error instanceof ApiError ? error.code : "";
        // 로그인이 풀렸으면 LoginRedirect가 로그인 화면으로 보낸다
        if (gone || code === "AUTH_REQUIRED") return;
        setProblem(code === "NOT_FOUND" || code === "INVALID_INPUT" ? "closed" : "failed");
      },
    );
    return () => {
      gone = true;
    };
  }, [roomId, tries]);

  function retry() {
    setProblem(undefined);
    setTries(tries + 1);
  }

  if (problem === "closed") return <RoomNotFound />;
  if (problem === "failed") return <RoomLoadFailed onRetry={retry} />;
  return state ? <OpenRoom state={state} /> : <RoomLoading />;
}
