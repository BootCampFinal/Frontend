import Image from "next/image";
import { useEffect, useState } from "react";
import type { OpenMap } from "../model/open-map";

const [NEAREST, FARTHEST] = [1, 14];

/** 지도를 키우고 줄이는 버튼. 좁은 화면에서는 손가락으로 한다. */
export function ZoomButtons({ on: { maps, map } }: { on: OpenMap }) {
  const [level, setLevel] = useState(() => map.getLevel());

  useEffect(() => {
    const update = () => setLevel(map.getLevel());
    maps.event.addListener(map, "zoom_changed", update);
    return () => maps.event.removeListener(map, "zoom_changed", update);
  }, [maps, map]);

  const button = (label: string, icon: string, next: number) => (
    <button
      type="button"
      aria-label={label}
      aria-disabled={next < NEAREST || next > FARTHEST}
      onClick={() => {
        if (next >= NEAREST && next <= FARTHEST) map.setLevel(next, { animate: true });
      }}
      className="flex size-10 cursor-pointer items-center justify-center rounded-[11px] hover:bg-tile focus-visible:outline-2 focus-visible:outline-navy aria-disabled:cursor-default aria-disabled:bg-white aria-disabled:*:opacity-35"
    >
      <Image src={`/images/icons/${icon}.svg`} alt="" width={19} height={19} />
    </button>
  );

  return (
    <div className="absolute right-5 bottom-[61px] z-10 rounded-[11px] bg-white shadow-card max-lg:hidden">
      {button("지도 크게", "zoom-in", level - 1)}
      <div className="h-px bg-line" />
      {button("지도 작게", "zoom-out", level + 1)}
    </div>
  );
}
