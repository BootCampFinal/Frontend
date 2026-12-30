import { Animated, INK, PinShape } from "@/shared/ui";

const LOOP = 3800;
const FOURS = [
  { x: 572, side: -1 },
  { x: 776, side: 1 },
];

/** 4와 4 사이에 쏙 떨어져 404의 0이 되는 핀. 떨어질 때는 그림 위로 벗어난다. */
export function PopInPin() {
  return (
    <svg viewBox="504 272 340 176" aria-hidden="true" className="w-full overflow-visible">
      {FOURS.map(({ x, side }) => (
        <g key={x} transform={`translate(${x} 446)`}>
          <Animated
            as="g"
            loop
            ms={LOOP}
            easing="ease-in-out"
            frames={[
              { transform: "none" },
              { transform: "none", offset: 0.2 },
              { transform: `translateX(${side * 16}px) rotate(${side * 14}deg)`, offset: 0.26 },
              { transform: `rotate(${side * -6}deg)`, offset: 0.34 },
              { transform: "none", offset: 0.42 },
              { transform: "none" },
            ]}
          >
            <text y="-10" textAnchor="middle" fontSize="150" fontWeight="700" className="fill-navy">
              4
            </text>
          </Animated>
        </g>
      ))}
      <g transform="translate(674 440)">
        <Animated
          as="g"
          loop
          ms={LOOP}
          easing="ease-in-out"
          frames={[
            { transform: "translateY(-200px)", opacity: 0 },
            { transform: "translateY(-90px)", opacity: 1, offset: 0.12 },
            { transform: "scale(1.3, .68)", offset: 0.22 },
            { transform: "translateY(-44px) scale(.9, 1.1)", offset: 0.32 },
            { transform: "translateY(-52px) scaleX(-1)", offset: 0.42 },
            { transform: "none", offset: 0.54 },
            { transform: "rotate(-10deg)", offset: 0.68 },
            { transform: "rotate(10deg)", offset: 0.8 },
            { transform: "none", opacity: 1, offset: 0.9 },
            { transform: "translateY(-30px) scale(.6)", opacity: 0 },
          ]}
        >
          <g transform="scale(.443)">
            <PinShape color={INK.yellow} face="glad" />
          </g>
        </Animated>
      </g>
    </svg>
  );
}
