/** 기기에서 「움직임 줄이기」를 켜 두었는지 */
export const prefersCalm = () =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
