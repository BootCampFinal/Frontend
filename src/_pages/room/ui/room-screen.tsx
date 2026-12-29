"use client";

import { useRoomState } from "@/entities/room";
import { RoomLoadFailed, RoomNotFound } from "./notices";
import { OpenRoom } from "./open-room";
import { RoomLoading } from "./room-loading";

/** 회의실 화면(S-04). 회의실 상태(API-11)를 여기서 받아 각 기능에 넘긴다. */
export function RoomScreen({ roomId, justCreated = false }: { roomId: number; justCreated?: boolean }) {
  const { state, problem, retry, reload } = useRoomState(roomId);

  if (problem === "closed") return <RoomNotFound />;
  if (state) return <OpenRoom state={state} justCreated={justCreated} onReload={reload} />;
  return problem === "failed" ? <RoomLoadFailed onRetry={retry} /> : <RoomLoading />;
}
