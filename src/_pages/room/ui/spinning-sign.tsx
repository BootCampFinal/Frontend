import { Animated, INK, PinShape } from "@/shared/ui";

const SIGNS = [
  { y: 321, color: INK.yellow, ms: 1700 },
  { y: 357, color: INK.sky, ms: 2300 },
  { y: 393, color: INK.coral, ms: 1400 },
];
const orbit = Array.from({ length: 13 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  return { transform: `translate(${Math.cos(angle) * 48}px, ${Math.sin(angle) * 12}px) scale(${1 + Math.sin(angle) * 0.25})` };
});

/** 빙글빙글 도는 이정표 앞에서 어지러운 핀 */
export function SpinningSign() {
  return (
    <svg viewBox="500 272 340 176" aria-hidden="true" className="w-full">
      <path d="M600 306V438" strokeWidth="10" strokeLinecap="round" className="stroke-navy" />
      <ellipse cx="600" cy="439" rx="32" ry="5" className="fill-navy/15" />
      {SIGNS.map(({ y, color, ms }, i) => (
        <g key={y} transform={`translate(600 ${y})`}>
          <Animated
            as="g"
            loop
            ms={ms}
            delay={-i * 300}
            easing="ease-in-out"
            frames={[{ transform: "scaleX(1)" }, { transform: "scaleX(-1)" }, { transform: "scaleX(1)" }]}
          >
            <path d="M-48 -13H30L50 0L30 13H-48Z" fill={color} strokeWidth="3" strokeLinejoin="round" className="stroke-navy" />
            <text x="-8" y="7.5" textAnchor="middle" fontSize="21" fontWeight="700" className="fill-navy">
              ?
            </text>
          </Animated>
        </g>
      ))}
      <g transform="translate(732 438)">
        <Animated
          as="g"
          loop
          ms={1500}
          easing="ease-in-out"
          frames={[{ transform: "rotate(-13deg)" }, { transform: "rotate(13deg) scale(1.03, .96)" }, { transform: "rotate(-13deg)" }]}
        >
          <g transform="scale(.4)">
            <PinShape face="doze" />
          </g>
        </Animated>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} transform="translate(732 320)">
          <Animated as="g" loop ms={1800} delay={-i * 600} easing="ease-in-out" frames={orbit} transform={`translate(${(i - 1) * 40} ${i === 1 ? -10 : 0})`}>
            <path d="M0 -11C.7 -4 3.4 -.7 10.6 0C3.4 .7 .7 4 0 11C-.7 4 -3.4 .7 -10.6 0C-3.4 -.7 -.7 -4 0 -11Z" fill={INK.yellow} />
          </Animated>
        </g>
      ))}
    </svg>
  );
}
