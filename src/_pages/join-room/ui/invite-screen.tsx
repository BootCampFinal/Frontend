"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { enterInvite, type Entered } from "@/features/join-room";
import { entryPath } from "@/shared/lib";
import { InviteCard } from "./invite-card";
import { InviteExpired, InviteLoadFailed, InviteNotFound, RoomFull } from "./notices";

/** 초대 링크로 입장하는 화면(S-06). 로그인한 사람은 묻지 않고 바로 들여보낸다. */
export function InviteScreen({ code }: { code: string }) {
  const router = useRouter();
  const [result, setResult] = useState<Entered>();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    enterInvite(code).then((found) => {
      if (gone) return;
      if (found.kind === "joined") router.replace(`/rooms/${found.roomId}`);
      else setResult(found);
    });
    return () => {
      gone = true;
    };
  }, [router, code, tries]);

  function retry() {
    setResult(undefined);
    setTries(tries + 1);
  }

  const loginHref = entryPath("/login", `/i/${code}`);
  switch (result?.kind) {
    case "expired":
      return <InviteExpired loginHref={result.loggedOut ? loginHref : undefined} />;
    case "missing":
      return <InviteNotFound />;
    case "full":
      return <RoomFull />;
    case "failed":
      return <InviteLoadFailed onRetry={retry} />;
    default:
      return <InviteCard roomName={result?.kind === "invited" ? result.roomName : undefined} loginHref={loginHref} />;
  }
}
