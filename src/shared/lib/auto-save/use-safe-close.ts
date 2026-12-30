"use client";

import { useState } from "react";
import type { SaveStatus } from "./use-auto-save";

type Options = { status: SaveStatus; flush: () => Promise<boolean>; stop: () => void; onClose: () => void };

/** 자동 저장하는 창을 닫을 때 저장을 마치고 닫는다. 저장하지 못했거나 오래 걸리면 정말 닫을지 묻는다 (F-SYNC-03). */
export function useSafeClose({ status, flush, stop, onClose }: Options) {
  const [asking, setAsking] = useState<boolean>();
  const [closing, setClosing] = useState(false);

  async function close() {
    if (closing || status === "failed") return setAsking(true);
    setClosing(true);
    const done = await flush();
    setClosing(false);
    if (done) onClose();
  }

  return {
    /** 묻고 있으면 true, 물어본 뒤에는 false다. */
    asking,
    /** 닫으려고 저장이 끝나기를 기다리는 중이다. */
    closing,
    close,
    stay: () => setAsking(false),
    /** 저장하지 못한 것을 버리고 닫는다. */
    leave() {
      stop();
      onClose();
    },
  };
}
