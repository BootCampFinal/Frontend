import { Animated, INK } from "@/shared/ui";

const STAR = "M0 -80C5 -28 24 -5 76 0C24 5 5 28 0 80C-5 28 -24 5 -76 0C-24 -5 -5 -28 0 -80Z";
const COLORS = [INK.coral, INK.yellow, INK.navy];

type Props = { radius?: number; delay?: number; colors?: string[]; size?: number };

/** 가운데(0, 0)에서 사방으로 터지는 축하 조각. svg 안에 넣는다. size는 조각 크기의 배율이다. */
function Burst({ radius = 90, delay = 0, colors = COLORS, size = 1 }: Props) {
  return Array.from({ length: 12 }, (_, i) => {
    const angle = (i / 12) * Math.PI * 2 + 0.3;
    const far = radius * (0.75 + (i % 4) / 8);
    const x = Math.cos(angle) * far;
    const y = Math.sin(angle) * far;
    const color = colors[i % 3 ? i % 3 : (i / 3) % 3];
    return (
      <Animated
        key={i}
        as="g"
        ms={750}
        delay={delay}
        style={{ opacity: 0 }}
        frames={[
          { opacity: 1, transform: "translate(0px, 0px) scale(.3)" },
          { opacity: 1, transform: `translate(${x}px, ${y}px) rotate(${angle + 1.6}rad)`, offset: 0.7 },
          { opacity: 0, transform: `translate(${x * 1.15}px, ${y * 1.15 + 14}px) rotate(${angle + 2.4}rad) scale(.4)` },
        ]}
      >
        {i % 3 ? (
          <rect x={-5 * size} y={(i % 3 === 1 ? -10 : -5) * size} width={10 * size} height={(i % 3 === 1 ? 20 : 10) * size} rx={5 * size} fill={color} />
        ) : (
          <path d={STAR} transform={`scale(${0.15 * size})`} fill={color} />
        )}
      </Animated>
    );
  });
}

/** 화면의 한 점(부모 상자 기준)에서 터뜨린다. */
export function BurstAt({ x, y, ...burst }: Props & { x: number; y: number }) {
  return (
    <svg width="1" height="1" aria-hidden="true" className="pointer-events-none absolute overflow-visible" style={{ left: x, top: y }}>
      <Burst {...burst} />
    </svg>
  );
}
