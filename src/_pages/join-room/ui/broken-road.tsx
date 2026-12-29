import { Animated, INK, PinShape } from "@/shared/ui";

const LOOP = 5200;
const step = (x: number, y: number, offset: number, more = "") => ({ transform: `translate(${x}px, ${y}px) ${more}`, offset });

/** 걸어가다 길이 끊긴 것을 보고 깜짝 놀라 돌아오는 핀 */
export function BrokenRoad() {
  return (
    <svg viewBox="484 262 380 176" aria-hidden="true" className="w-full">
      <g transform="translate(484 394)">
        <path d="M0 16H236L228 25L240 34H0ZM380 16H318L326 25L314 34H380Z" fill={INK.sky} />
        <g strokeWidth="4" strokeDasharray="10 9" strokeLinecap="round" className="stroke-navy">
          <path d="M14 16H226" />
          <path d="M330 16H368" opacity=".35" />
        </g>
      </g>
      <g transform="translate(530 410)">
        <Animated
          as="g"
          loop
          ms={LOOP}
          easing="ease-in-out"
          frames={[
            step(0, 0, 0),
            step(30, -26, 0.06),
            step(60, 0, 0.12),
            step(90, -26, 0.18),
            step(120, 0, 0.24),
            step(150, -26, 0.3),
            step(174, 0, 0.36),
            step(182, 2, 0.44, "rotate(32deg)"),
            step(182, 2, 0.52, "rotate(32deg)"),
            step(160, -40, 0.57, "rotate(-14deg)"),
            step(150, 0, 0.62),
            step(150, 0, 0.66, "scaleX(-1)"),
            step(105, -24, 0.74, "scaleX(-1)"),
            step(70, 0, 0.82, "scaleX(-1)"),
            step(35, -24, 0.9, "scaleX(-1)"),
            step(0, 0, 0.96, "scaleX(-1)"),
            step(0, 0, 1),
          ]}
        >
          <g transform="scale(.336)">
            <PinShape />
          </g>
        </Animated>
      </g>
      <g transform="translate(747 304)">
        <Animated
          as="g"
          loop
          ms={LOOP}
          easing="ease-in-out"
          frames={[
            { opacity: 0, transform: "scale(0)" },
            { opacity: 0, transform: "scale(0)", offset: 0.46 },
            { opacity: 1, transform: "scale(1.3) rotate(10deg)", offset: 0.52 },
            { opacity: 1, transform: "none", offset: 0.64 },
            { opacity: 0, transform: "translateY(-16px)", offset: 0.72 },
            { opacity: 0, transform: "translateY(-16px)" },
          ]}
        >
          <path d="M0 -17V5" stroke={INK.coral} strokeWidth="9" strokeLinecap="round" />
          <circle cy="19" r="5" fill={INK.coral} />
        </Animated>
      </g>
    </svg>
  );
}
