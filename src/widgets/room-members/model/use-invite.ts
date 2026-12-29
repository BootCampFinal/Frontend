import { useEffect, useState } from "react";
import { fetchInvite, type Invite } from "@/entities/room";

/**
 * 화면에 나타날 때 초대 링크를 받는다. 실패하면 한 번 더 해 보고, 그래도 안 되면 failed가 된다 (F-INVITE-01).
 * 일행을 내보내면 링크가 바뀌므로 `memberIds`에서 누가 빠지면 다시 받는다. 그동안은 옛 링크라서 `outdated`다.
 */
export function useInvite(roomId: number, memberIds = "") {
  const [invite, setInvite] = useState<Invite>();
  const [outdated, setOutdated] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [known, setKnown] = useState(memberIds);

  if (known !== memberIds) {
    setKnown(memberIds);
    const now = memberIds.split(",");
    if (known.split(",").some((id) => !now.includes(id))) {
      setOutdated(true);
      retry();
    }
  }

  useEffect(() => {
    let gone = false;
    fetchInvite(roomId)
      .catch(() => fetchInvite(roomId))
      .then(
        (found) => {
          if (gone) return;
          setInvite(found);
          setOutdated(false);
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

  return { invite, outdated, failed, retry, setInvite };
}
