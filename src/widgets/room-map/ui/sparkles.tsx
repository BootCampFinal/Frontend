"use client";

import { useEffect, useRef } from "react";
import { dayColor } from "../model/day-color";
import { scatter } from "./pin-motion";

const STAR = "M0-80C5-28 24-5 76 0C24 5 5 28 0 80C-5 28-24 5-76 0C-24-5-5-28 0-80Z";
const COLORS = [dayColor(1), dayColor(3), "var(--color-navy)"];

/** 핀이 꽂힐 때 한 번 퍼지는 별과 조각 12개. 평소에는 보이지 않는다. */
export function Sparkles() {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const running = Array.from(ref.current?.children ?? [], scatter);
    return () => running.forEach((animation) => animation?.cancel());
  }, []);

  return (
    <svg ref={ref} className="pointer-events-none absolute top-8 left-1/2 size-px overflow-visible">
      {Array.from({ length: 12 }, (_, i) =>
        i % 3 === 0 ? (
          <g key={i} className="opacity-0">
            <path d={STAR} transform="scale(0.1)" fill={COLORS[(i / 3) % 3]} />
          </g>
        ) : (
          <rect
            key={i}
            x={-3.5}
            y={i % 3 === 1 ? -7 : -3.5}
            width={7}
            height={i % 3 === 1 ? 14 : 7}
            rx={3.5}
            fill={COLORS[i % 3]}
            className="opacity-0"
          />
        ),
      )}
    </svg>
  );
}
