/**
 * 지도 핀의 움직임. 이영주 님의 「미정 이펙트」에서 값을 옮겼다.
 * 빠르기를 움직임 전체에 한 번 걸어야 해서 CSS keyframes 대신 animate()를 쓴다.
 * 「움직임 줄이기」를 켜 둔 사람에게는 처음부터 끝난 모습이 보인다.
 */
function play(element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
  // 테스트 환경(jsdom)에는 matchMedia와 animate가 없다
  if (!window.matchMedia || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
  return element.animate(frames, options);
}

/** 제자리에서 살짝 오르내린다. 핀마다 어긋나게 움직이도록 몇 번째 핀인지 받는다. */
export function float(element: Element, index: number) {
  return play(element, [{ transform: "translateY(0)" }, { transform: "translateY(-4px)" }], {
    duration: 1400,
    delay: -370 * index,
    iterations: Infinity,
    direction: "alternate",
    easing: "ease-in-out",
  });
}

/** 위에서 떨어져 꽂힌다. */
export function drop(element: Element) {
  return play(
    element,
    [
      { transform: "translateY(-170px) scaleX(-1)" },
      { transform: "translateY(-60px) scaleX(1)", offset: 0.35 },
      { transform: "translateY(0) scale(1.3, 0.65)", offset: 0.65 },
      { transform: "translateY(-18px) scale(0.9, 1.12)", offset: 0.82 },
      { transform: "none" },
    ],
    { duration: 700, easing: "ease-in" },
  );
}

/** 꽂히는 순간 반짝이 조각 하나가 바깥으로 퍼진다. */
export function scatter(element: Element, index: number) {
  const angle = (index / 12) * Math.PI * 2 + 0.3;
  const distance = 41 * (0.75 + (index % 4) / 8); // 원래 62. 핀 너비 54가 36이 된 만큼 줄였다
  const x = Math.cos(angle) * distance;
  const y = Math.sin(angle) * distance;
  return play(
    element,
    [
      { opacity: 1, transform: "scale(0.3)" },
      { opacity: 1, transform: `translate(${x}px, ${y}px) rotate(${angle + 1.6}rad)`, offset: 0.7 },
      {
        opacity: 0,
        transform: `translate(${x * 1.15}px, ${y * 1.15 + 9}px) rotate(${angle + 2.4}rad) scale(0.4)`,
      },
    ],
    { duration: 750, delay: 460, easing: "ease-out" },
  );
}
