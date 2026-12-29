import type { ReactNode } from "react";
import { INK } from "./pin-colors";

/** 핀 캐릭터. 이영주 님의 「미정 이펙트」에서 옮겼다. 뾰족한 끝이 (0, 0), 머리 가운데가 (0, -184), 머리 반지름이 100이다. */
export const PIN =
  "M-100.1 -184A100 100 0 0 1 100.1 -184C100.1 -171 98.4 -158 93.8 -145C89.6 -133.3 82.4 -121.7 75.7 -110C68 -96.7 59.8 -83.3 51 -70C42.1 -56.7 32.9 -43.3 23.9 -30C17.9 -21 11.9 -12 6.4 -3Q0 6 -6.4 -3C-11.9 -12 -17.9 -21 -23.9 -30C-32.9 -43.3 -42.1 -56.7 -51 -70C-59.8 -83.3 -68 -96.7 -75.7 -110C-82.4 -121.7 -89.6 -133.3 -93.8 -145C-98.4 -158 -100.1 -171 -100.1 -184Z";

type Face = "smile" | "wink" | "glad" | "doze" | "ask" | "home";

/** 핀 하나. svg 안에 넣는다. order를 주면 얼굴 대신 숫자를 적고, done이면 체크를 붙인다. */
export function PinShape({ color = INK.coral, face = "smile", order, done }: { color?: string; face?: Face; order?: number; done?: boolean }) {
  const white = color === INK.white;
  return (
    <>
      <path d={PIN} fill={color} stroke={white ? INK.edge : "none"} strokeWidth="6" />
      <g transform="translate(0 -184)">
        <circle r="60" fill={white ? INK.shade : INK.cream} />
        {order ? <Order value={order} /> : FACES[face]}
      </g>
      {done && (
        <g transform="translate(74 -108)">
          <circle r="42" fill="#fff" />
          <circle r="34" className="fill-navy" />
          <path d="M-15 1L-4 12L16 -11" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </>
  );
}

function Order({ value }: { value: number }) {
  return (
    <text y="31" textAnchor="middle" fontSize={value > 9 ? 74 : 88} fontWeight="700" className="fill-navy">
      {value}
    </text>
  );
}

const line = (d: string, width = 5.5) => (
  <path d={d} fill="none" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" className="stroke-navy" />
);
const eye = (x: number) => <ellipse cx={x} cy="-8" rx="7" ry="10.5" className="fill-navy" />;
const cheeks = (
  <g fill={INK.cheek}>
    <ellipse cx="-36" cy="13" rx="10" ry="7" />
    <ellipse cx="36" cy="13" rx="10" ry="7" />
  </g>
);
const smilingEyes = line("M-29 -4Q-20.5 -18 -12 -4M12 -4Q20.5 -18 29 -4");
const smilingMouth = line("M-13 14Q0 29 13 14");
const openMouth = (
  <>
    <path d="M-16 10H16Q19 10 18.5 13.5C16.5 25 9 31 0 31S-16.5 25 -18.5 13.5Q-19 10 -16 10Z" className="fill-navy" />
    <path d="M-9 25.5C-7 20.5 -3.5 18.5 0 18.5S7 20.5 9 25.5C6.5 28 3.5 29 0 29S-6.5 28 -9 25.5Z" fill={INK.cheek} />
  </>
);

/** 얼굴. 가운데가 (0, 0), 반지름이 60이다. */
const FACES: Record<Face, ReactNode> = {
  smile: <>{eye(-20)}{eye(20)}{cheeks}{smilingMouth}</>,
  wink: <>{eye(-20)}{line("M12 -5Q20.5 -19 29 -5")}{cheeks}{openMouth}</>,
  glad: <>{smilingEyes}{cheeks}{openMouth}</>,
  doze: <>{smilingEyes}{cheeks}{smilingMouth}</>,
  ask: (
    <>
      {line("M-15 -16C-15 -28 -7 -34 2 -34C12 -34 19 -27 19 -18C19 -4 2 -4 2 9", 11.5)}
      <circle cx="2" cy="28" r="7.5" className="fill-navy" />
    </>
  ),
  home: (
    <path
      d="M0 -33.5Q3 -33.5 5.5 -31L35 -3.5Q38 0 33.5 1H25V24Q25 29 20 29H8V13Q8 10 5 10H-5Q-8 10 -8 13V29H-20Q-25 29 -25 24V1H-33.5Q-38 0 -35 -3.5L-5.5 -31Q-3 -33.5 0 -33.5Z"
      className="fill-navy"
    />
  ),
};
