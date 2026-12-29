"use client";

import { useEffect, useRef, useState } from "react";
import { followRoom, type RoomProblem, type RoomState } from "./follow-room";

/** 회의실 상태. 다른 사람이 바꾸면 저절로 새 내용이 된다. */
export function useRoomState(roomId: number) {
  const [state, setState] = useState<RoomState>();
  const [problem, setProblem] = useState<RoomProblem>();
  const [tries, setTries] = useState(0);

  const following = useRef<ReturnType<typeof followRoom>>(null);

  useEffect(() => {
    const room = followRoom(roomId, { onState: setState, onProblem: setProblem });
    following.current = room;
    return room.stop;
  }, [roomId, tries]);

  /** 보던 화면은 그대로 두고 회의실 상태를 다시 받는다. */
  const reload = () => following.current?.reload();

  function retry() {
    setProblem(undefined);
    setTries(tries + 1);
  }

  return { state, problem, retry, reload };
}
