import { useEffect, useLayoutEffect, useRef } from "react";
import { cardSpot } from "../model/card-spot";
import type { Point } from "../model/map-focus";
import type { OpenMap } from "../model/open-map";

/** 핀에 딸린 카드의 모양. 넓은 화면은 핀 옆에, 좁은 화면은 아래에 뜬다. 여백과 너비는 쓰는 곳에서 정한다. */
export const MAP_CARD =
  "absolute inset-x-0 bottom-0 z-20 rounded-t-[22px] bg-white px-4 shadow-dialog outline-none lg:inset-x-auto lg:top-(--y) lg:bottom-auto lg:left-(--x) lg:rounded-2xl lg:p-4 lg:shadow-menu";

/** 넓은 화면에서 핀을 끄는 동안 카드가 핀을 가리지 않게 숨긴다. 없애면 초점을 잃는다. */
export const HIDDEN_CARD = "lg:pointer-events-none lg:opacity-0";

/** 카드가 핀을 따라다니게 하고, 처음 뜰 때 초점을 옮긴다. */
export function useMapCard(on: OpenMap, { latitude, longitude }: Point) {
  const card = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const element = card.current!;
    const follow = () => {
      const { width, height } = element.getBoundingClientRect();
      const { x, y } = cardSpot(on.pointOf({ latitude, longitude }), { width, height }, on.size());
      element.style.setProperty("--x", `${x}px`);
      element.style.setProperty("--y", `${y}px`);
    };
    // 아래에 뜬 창이 핀을 가리면 지도를 올린다
    const uncover = () => {
      const hidden = on.pointOf({ latitude, longitude }).y + 20 - element.offsetTop;
      if (isSheet(element, on) && hidden > 0) on.map.panBy(0, hidden);
    };
    follow();
    uncover();

    // 알림이 붙어 카드가 커져도 핀을 가리지 않게 다시 놓는다
    let height = element.offsetHeight;
    const resize = new ResizeObserver(() => {
      if (element.offsetHeight === height) return; // 지켜보기 시작할 때도 한 번 불린다
      height = element.offsetHeight;
      follow();
      uncover();
    });
    resize.observe(element);
    const stop = on.onMove(follow);
    return () => {
      stop();
      resize.disconnect();
    };
  }, [on, latitude, longitude]);

  useEffect(() => {
    // 아래에 뜬 창에서 바로 적는 칸으로 가면 휴대폰 자판이 핀을 가린다
    const input = isSheet(card.current!, on) ? null : card.current!.querySelector("input");
    (input ?? card.current!).focus({ preventScroll: true });
  }, [on]);

  return card;
}

const isSheet = (card: HTMLElement, on: OpenMap) => card.offsetWidth >= on.size().width;
