"use client";

import { useEffect, useState } from "react";
import { fetchRoomState, type RoomState } from "@/entities/room";
import { ApiError } from "@/shared/api";
import { RoomLoadFailed, RoomNotFound } from "./notices";
import { OpenRoom } from "./open-room";
import { RoomLoading } from "./room-loading";

/** 회의실 화면(S-04). 회의실 상태(API-11)를 여기서 받아 각 기능에 넘긴다. */
export function RoomScreen({ roomId, justCreated = false }: { roomId: number; justCreated?: boolean }) {
  const [state, setState] = useState<RoomState>();
  const [problem, setProblem] = useState<"closed" | "failed">();
  const [loads, setLoads] = useState(0);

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
  }, [roomId, loads]);

  /** 보던 화면은 그대로 두고 회의실 상태를 다시 받는다. */
  const reload = () => setLoads((count) => count + 1);

  function retry() {
    setProblem(undefined);
    reload();
  }

  if (problem === "closed") return <RoomNotFound />;
  if (state) return <OpenRoom state={state} justCreated={justCreated} onReload={reload} />;
  return problem === "failed" ? <RoomLoadFailed onRetry={retry} /> : <RoomLoading />;
}
