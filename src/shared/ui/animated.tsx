"use client";

import { type CSSProperties, type ReactNode, type Ref, useLayoutEffect, useRef } from "react";

/** 기기에서 「움직임 줄이기」를 켜 두었는지 */
const prefersCalm = () =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

type Props = {
  as?: "div" | "span" | "g";
  /** 없으면 움직이지 않는다. 바뀌면 처음부터 다시 움직인다. */
  frames?: Keyframe[];
  ms: number;
  delay?: number;
  easing?: string;
  loop?: boolean;
  alternate?: boolean;
  className?: string;
  style?: CSSProperties;
  transform?: string;
  children?: ReactNode;
};

/**
 * 화면에 나타날 때 한 번(loop면 계속) 움직이는 상자.
 * 「움직임 줄이기」를 켜 둔 사람에게는 한 번짜리는 끝난 모습, 계속하는 것은 멈춘 모습을 보여 준다.
 */
export function Animated({ as = "div", frames, ms, delay = 0, easing = "ease-out", loop, alternate, children, ...rest }: Props) {
  const ref = useRef<HTMLElement>(null);
  const spec = frames && JSON.stringify({ frames, ms, delay, easing, loop, alternate });

  useLayoutEffect(() => {
    const element = ref.current;
    if (!spec || !element?.animate) return;
    const move = JSON.parse(spec) as Required<Omit<Props, "children">>;
    const calm = prefersCalm();
    if (calm && move.loop) return;
    const animation = element.animate(move.frames, {
      duration: calm ? 1 : move.ms,
      delay: calm ? 0 : move.delay,
      easing: move.easing,
      iterations: move.loop ? Infinity : 1,
      direction: move.alternate ? "alternate" : "normal",
      fill: "both",
    });
    return () => animation.cancel();
  }, [spec]);

  const Tag = as as "div";
  return (
    <Tag ref={ref as Ref<HTMLDivElement>} {...rest}>
      {children}
    </Tag>
  );
}
