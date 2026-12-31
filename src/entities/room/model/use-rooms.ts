import { useEffect, useState } from "react";
import { ApiError } from "@/shared/api";
import { fetchRooms, type RoomSummary } from "../api/fetch-rooms";

/** 내 회의실을 최근에 바뀐 순서로 불러온다. 로그인하지 않은 것은 실패로 치지 않고 loggedOut으로 알린다. */
export function useRooms() {
  const [rooms, setRooms] = useState<RoomSummary[]>();
  const [failure, setFailure] = useState<"failed" | "loggedOut">();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    fetchRooms().then(
      (found) => {
        if (!gone) setRooms(found);
      },
      (error) => {
        const loggedOut = error instanceof ApiError && error.code === "AUTH_REQUIRED";
        if (!gone) setFailure(loggedOut ? "loggedOut" : "failed");
      },
    );
    return () => {
      gone = true;
    };
  }, [tries]);

  function retry() {
    setFailure(undefined);
    setTries(tries + 1);
  }

  return { rooms, failed: failure === "failed", loggedOut: failure === "loggedOut", retry };
}
