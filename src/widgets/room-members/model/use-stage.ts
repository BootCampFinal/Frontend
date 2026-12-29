"use client";

import { useEffect, useState } from "react";
import { prefersCalm } from "@/shared/lib";

/** 나타난 뒤 정한 시각(밀리초)이 몇 개 지났는지 알려 준다. 표정처럼 중간에 바뀌는 것에 쓴다. */
export function useStage(...marks: number[]) {
  const [stage, setStage] = useState(0);
  const key = marks.join();

  useEffect(() => {
    const timers = key.split(",").map((ms, i) => setTimeout(() => setStage(i + 1), prefersCalm() ? 0 : Number(ms)));
    return () => timers.forEach(clearTimeout);
  }, [key]);

  return stage;
}
