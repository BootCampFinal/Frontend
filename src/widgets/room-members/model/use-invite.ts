import { useEffect, useState } from "react";
import { fetchInvite, type Invite } from "@/entities/room";

/** 화면에 나타날 때 초대 링크를 받는다. 실패하면 한 번 더 해 보고, 그래도 안 되면 failed가 된다 (F-INVITE-01). */
export function useInvite(roomId: number) {
  const [invite, setInvite] = useState<Invite>();
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    fetchInvite(roomId)
      .catch(() => fetchInvite(roomId))
      .then(
        (found) => {
          if (!gone) setInvite(found);
        },
        () => {
          if (!gone) setFailed(true);
        },
      );
    return () => {
      gone = true;
    };
  }, [roomId, tries]);

  function retry() {
    setFailed(false);
    setTries(tries + 1);
  }

  return { invite, failed, retry };
}
