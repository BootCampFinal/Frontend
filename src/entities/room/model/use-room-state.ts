"use client";

import { useEffect, useState } from "react";
import { followRoom, type RoomProblem, type RoomState } from "./follow-room";

/** 회의실 상태. 다른 사람이 바꾸면 저절로 새 내용이 된다. */
export function useRoomState(roomId: number) {
  const [state, setState] = useState<RoomState>();
  const [problem, setProblem] = useState<RoomProblem>();
  const [tries, setTries] = useState(0);

  useEffect(() => followRoom(roomId, { onState: setState, onProblem: setProblem }), [roomId, tries]);

  function retry() {
    setProblem(undefined);
    setTries(tries + 1);
  }

  return { state, problem, retry };
}
