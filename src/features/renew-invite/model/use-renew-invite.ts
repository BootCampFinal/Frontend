import { useState } from "react";
import type { Invite } from "@/entities/room";
import { renewInvite } from "../api/renew-invite";

/** 새 초대 링크를 만든다. 실패하면 한 번 더 해 보고, 그래도 안 되면 failed가 된다. */
export function useRenewInvite(roomId: number, onRenewed: (invite: Invite) => void) {
  const [status, setStatus] = useState<"idle" | "sending" | "failed">("idle");

  async function renew() {
    setStatus("sending");
    try {
      onRenewed(await renewInvite(roomId).catch(() => renewInvite(roomId)));
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }

  return { renew, renewing: status === "sending", renewFailed: status === "failed" };
}
