"use client";

import { useLayoutEffect, useRef } from "react";
import { prefersCalm } from "@/shared/lib";
import { INK, PIN } from "@/shared/ui";

/** t가 from에서 to까지 간 정도 */
const at = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const smooth = (k: number) => k * k * (3 - 2 * k);

/**
 * 안내도 앞에서 헤매는 핀. 아리송해하다가, 돋보기로 들여다보고, 갸웃하고, 지도를 다시 본다.
 * 입과 팔의 모양이 이어져 바뀌므로 CSS 대신 매 프레임 좌표를 계산한다.
 */
export function GuideMap() {
  const ref = useRef<SVGSVGElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    draw(root, 0);
    if (prefersCalm()) return;

    let frame = 0;
    let started: number | undefined;
    const tick = (now: number) => {
      started ??= now;
      draw(root, ((now - started) % LOOP) / LOOP);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg ref={ref} viewBox="484 254 400 200" aria-hidden="true" className="w-full">
      <Board />
      <text data-part="huh" x="651" y="297" textAnchor="middle" fontSize="40" fontWeight="700" fill={INK.coral} opacity="0">
        ?
      </text>
      {/* 핀 그림은 1칸이 약 6.6배 크게 그려져 있다 */}
      <g transform="translate(498 270) scale(.1525) translate(-120 -30)">
        <g data-part="body">
          <Body />
          <ellipse data-part="eye0" className="fill-navy" />
          <ellipse data-part="eye1" className="fill-navy" />
          <path data-part="mouth" strokeLinejoin="round" strokeLinecap="round" className="fill-navy stroke-navy" />
          <path data-part="brow" d="M552 408Q584 398 614 408M706 362Q740 332 774 350" fill="none" strokeWidth="17" strokeLinecap="round" className="stroke-navy" />
          <Cap />
          <g data-part="map">
            <PaperMap />
            <path d="M355 720C380 850 470 880 560 810" fill="none" stroke={ARM_EDGE} strokeWidth="108" strokeLinecap="round" />
            <path d="M355 720C380 850 470 880 560 810" fill="none" stroke={INK.coral} strokeWidth="88" strokeLinecap="round" />
          </g>
          <g data-part="arm" fill="none" strokeLinecap="round">
            <path data-part="arm0" stroke={ARM_EDGE} strokeWidth="108" />
            <path data-part="arm1" stroke={INK.coral} strokeWidth="88" />
          </g>
          <g data-part="lens" fill="none" strokeLinecap="round">
            <path d="M62 66L150 154" strokeWidth="44" className="stroke-navy" />
            <circle r="106" fill="#a8d8ff40" strokeWidth="28" className="stroke-navy" />
            <path d="M-64 -22Q-48 -64 -4 -72" stroke="#fff" strokeWidth="18" />
          </g>
          <circle data-part="hand" r="49" fill={INK.coral} />
        </g>
      </g>
    </svg>
  );
}

const LOOP = 6400;
const ARM_EDGE = "#d9493f";

type Mood = {
  /** 두 눈: x, y, 가로, 세로 */
  eyes: number[];
  /** 입: 윗선과 아랫선의 곡선 */
  mouth: number[];
  mouthWidth: number;
  brow: number;
  hand: number[];
  lens: number;
  mapUp: number;
  tilt: number;
  huh: number;
};

const puzzled: Mood = {
  eyes: [578, 468, 25, 38, 718, 458, 25, 38],
  mouth: [606, 564, 632, 530, 650, 594, 686, 556, 650, 594, 632, 530],
  mouthWidth: 17, brow: 0, hand: [996, 822], lens: 0, mapUp: 0, tilt: -5, huh: 0,
};
const peeking: Mood = {
  eyes: [560, 466, 25, 38, 706, 458, 34, 50],
  mouth: [606, 566, 623, 564, 640, 562, 658, 560, 640, 562, 623, 564],
  mouthWidth: 18, brow: 0, hand: [866, 598], lens: 1, mapUp: 0, tilt: -7, huh: 0,
};
const wondering: Mood = {
  eyes: [600, 466, 25, 38, 742, 452, 29, 43],
  mouth: [642, 566, 642, 531, 686, 531, 686, 566, 686, 601, 642, 601],
  mouthWidth: 1, brow: 1, hand: [1090, 572], lens: 0.82, mapUp: 0, tilt: 3, huh: 1,
};
const reading: Mood = {
  eyes: [578, 512, 20, 24, 724, 504, 20, 24],
  mouth: [626, 574, 640, 583, 654, 582, 668, 572, 654, 582, 640, 583],
  mouthWidth: 17, brow: 0, hand: [996, 776], lens: 0, mapUp: -46, tilt: 0, huh: 0,
};
/** 한 바퀴(0~1) 안에서 언제 어떤 표정인지 */
const KEYS: [number, Mood][] = [
  [0, puzzled], [0.24, puzzled], [0.34, peeking], [0.48, peeking], [0.57, wondering], [0.69, wondering], [0.79, reading], [0.92, reading], [1, puzzled],
];

function draw(root: SVGSVGElement, t: number) {
  const next = Math.max(1, KEYS.findIndex(([time]) => time >= t));
  const [from, a] = KEYS[next - 1];
  const [to, b] = KEYS[next];
  const k = smooth(at(t, from, to));
  const one = (key: "mouthWidth" | "brow" | "lens" | "mapUp" | "tilt" | "huh") => mix(a[key], b[key], k);
  const many = (key: "eyes" | "mouth" | "hand") => a[key].map((value, i) => Number(mix(value, b[key][i], k).toFixed(1)));
  const set = (part: string, attributes: Record<string, string | number>) => {
    const element = root.querySelector(`[data-part=${part}]`);
    for (const [name, value] of Object.entries(attributes)) element?.setAttribute(name, String(value));
  };

  const blink = [0.13, 0.84].reduce((open, time) => open * (1 - 0.9 * Math.max(0, 1 - Math.abs(t - time) / 0.016)), 1);
  const eyes = many("eyes");
  [0, 4].forEach((at, i) => set(`eye${i}`, { cx: eyes[at], cy: eyes[at + 1], rx: eyes[at + 2], ry: eyes[at + 3] * blink }));

  const m = many("mouth");
  set("mouth", { d: `M${m[0]} ${m[1]}C${m.slice(2, 8)}C${m.slice(8)} ${m[0]} ${m[1]}Z`, "stroke-width": one("mouthWidth") });
  set("brow", { opacity: one("brow"), transform: `translate(0 ${(1 - one("brow")) * 24})` });

  const [x, y] = many("hand");
  const lens = one("lens");
  const shown = Math.min(1, lens * 1.6);
  const arm = `M900 730Q${Math.max(920, x) + 40} ${(730 + y) / 2 + 20} ${x} ${y}`;
  set("lens", { opacity: shown, transform: `translate(${x - 140 * lens} ${y - 142 * lens}) scale(${Math.max(0.01, lens)})` });
  set("arm", { opacity: shown });
  set("arm0", { d: arm });
  set("arm1", { d: arm });
  set("hand", { cx: x, cy: y });

  set("map", { transform: `translate(0 ${one("mapUp")})` });
  set("body", { transform: `rotate(${one("tilt")} 625 1163)` });
  set("huh", { opacity: one("huh"), transform: `translate(0 ${(1 - one("huh")) * 10})` });
}

/** 뒤에서부터 다리, 가방, 핀, 얼굴 */
function Body() {
  return (
    <>
      <path d="M522 1020L450 1130M690 1030L748 1125" fill="none" strokeWidth="74" strokeLinecap="round" className="stroke-navy" />
      <g className="fill-navy">
        <ellipse cx="430" cy="1140" rx="72" ry="44" transform="rotate(-8 430 1140)" />
        <ellipse cx="770" cy="1128" rx="72" ry="44" transform="rotate(-18 770 1128)" />
        <path d="M215 760Q230 665 320 650L420 700L400 950Q260 960 225 900Q195 850 215 760Z" />
      </g>
      <rect x="228" y="808" width="100" height="88" rx="30" fill={INK.sky} />
      <path d={PIN} transform="translate(616 1150) scale(3.47)" fill={INK.coral} />
      <path d="M300 720C310 645 420 640 455 760" fill="none" strokeWidth="40" strokeLinecap="round" className="stroke-navy" />
      <circle cx="632" cy="496" r="200" fill={INK.cream} />
      <g fill={INK.cheek}>
        <ellipse cx="518" cy="540" rx="40" ry="27" />
        <ellipse cx="760" cy="526" rx="40" ry="27" />
      </g>
    </>
  );
}

function PaperMap() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M548 712L690 748L778 708L885 744L996 712L976 930L872 968L778 934L684 972L534 945Z" fill={INK.cream} strokeWidth="18" className="stroke-navy" />
      <path
        d="M560 930Q575 865 615 880Q660 900 680 955L675 960L545 938ZM780 748Q820 715 880 752Q885 800 845 825Q830 795 800 790Q775 775 780 748Z"
        fill={INK.sky}
      />
      <path d="M690 752L685 966M778 716L778 930M884 748L874 962" stroke="#e3d8c8" strokeWidth="8" />
      <path d="M646 828C690 866 720 850 770 820S820 860 862 868S894 850 910 845" strokeWidth="15" strokeDasharray="20 24" className="stroke-navy" />
      <circle cx="620" cy="812" r="22" fill={INK.coral} />
      <circle cx="926" cy="843" r="22" fill={INK.yellow} />
    </g>
  );
}

function Board() {
  return (
    <g transform="translate(670 278)" fill="none" strokeLinecap="round">
      <path d="M32 30V164M168 30V164" strokeWidth="11" className="stroke-navy" />
      <rect x="4" y="6" width="192" height="126" rx="12" fill={INK.cream} strokeWidth="7" className="stroke-navy" />
      <path d="M8 18Q8 9 18 9H182Q192 9 192 18V36H8Z" className="fill-navy" />
      <text x="100" y="29" textAnchor="middle" fontWeight="700" fontSize="18" fill="#fff">
        안내도
      </text>
      <path d="M22 64Q50 40 82 54T138 50Q176 46 178 78T150 118Q110 128 80 114T30 116Q12 92 22 64Z" fill="#d6ecd2" />
      <path d="M14 98Q46 84 52 128H16Z" fill={INK.sky} />
      <path d="M40 108C56 66 96 108 108 78S146 62 160 66" strokeWidth="4" strokeDasharray="6 7" className="stroke-navy" />
      <circle cx="40" cy="108" r="7" fill={INK.coral} />
      <circle cx="160" cy="66" r="7" fill={INK.yellow} />
      <text x="112" y="112" fontWeight="700" fontSize="24" fill={INK.coral}>
        ?
      </text>
    </g>
  );
}

function Cap() {
  return (
    <g transform="translate(-24 5)" className="fill-navy">
      <ellipse cx="493" cy="84" rx="27" ry="21" transform="rotate(-14 493 84)" />
      <path d="M342 250C362 165 432 82 535 72C625 64 678 98 704 152Q712 168 694 171C612 183 535 214 474 254L405 312L342 268Z" />
      <path d="M474 254C434 240 388 240 342 250C270 266 200 305 178 352C165 380 188 402 222 400C302 392 398 334 474 254Z" fill="#20265a" />
      <path d="M431 202L482 171" stroke={INK.cream} strokeWidth="27" strokeLinecap="round" fill="none" />
    </g>
  );
}
