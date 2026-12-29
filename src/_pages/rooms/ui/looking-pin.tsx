/**
 * 지도 위에서 두리번거리는 핀. 이영주 님의 「미정 이펙트」에서 옮겼다.
 * 움직임은 globals.css의 animate-pin-* 이고, 「움직임 줄이기」를 켜 둔 사람에게는 멈춘 그림이 보인다.
 * 핀은 뾰족한 끝이 (0, 0)이고 머리 가운데가 (0, -184)다.
 */
const PIN =
  "M-100.1 -184A100 100 0 0 1 100.1 -184C100.1 -171 98.4 -158 93.8 -145C89.6 -133.3 82.4 -121.7 75.7 -110C68 -96.7 59.8 -83.3 51 -70C42.1 -56.7 32.9 -43.3 23.9 -30C17.9 -21 11.9 -12 6.4 -3Q0 6 -6.4 -3C-11.9 -12 -17.9 -21 -23.9 -30C-32.9 -43.3 -42.1 -56.7 -51 -70C-59.8 -83.3 -68 -96.7 -75.7 -110C-82.4 -121.7 -89.6 -133.3 -93.8 -145C-98.4 -158 -100.1 -171 -100.1 -184Z";

// 피그마 캐릭터의 색
const CORAL = "#ff6e5c";
const SKY = "#a8d8ff";
const CREAM = "#fff4e3";
const CHEEK = "#ffae85";
const SHADE = "#fdeccb"; // 접힌 지도와 물음표 뒤

export function LookingPin({ className }: { className?: string }) {
  return (
    <svg viewBox="-215 -300 430 412" aria-hidden="true" className={className}>
      <ellipse cy="85" rx="189" ry="23" className="fill-navy/15" />
      <PaperMap />
      <QuestionPin />
      <HatPin />
    </svg>
  );
}

function PaperMap() {
  const outline = "M-184 -57.5L-92 -71.3L0 -57.5L92 -71.3L184 -57.5L198 71.3L99 52.9L0 71.3L-99 52.9L-198 71.3Z";
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      <clipPath id="looking-pin-map">
        <path d={outline} />
      </clipPath>
      <path d={outline} strokeWidth="18.4" className="fill-navy stroke-navy" />
      <path d={outline} fill={CREAM} />
      <path d="M-92 -71.3L0 -57.5V71.3L-99 52.9ZM92 -71.3L184 -57.5L198 71.3L99 52.9Z" fill={SHADE} />
      <g clipPath="url(#looking-pin-map)" fill={SKY}>
        <ellipse cx="-155" cy="69" rx="71" ry="48" />
        <ellipse cx="103.5" cy="-63" rx="80.5" ry="34.5" />
        <ellipse cx="144" cy="-34.5" rx="34.5" ry="27.6" />
      </g>
      <path
        d="M-144 20.3C-125 29 -102 34.5 -82 34.5C-22 34.5 22 -11.5 82 -11.5C102 -11.5 125 -6 144 2.7"
        fill="none"
        strokeWidth="6.9"
        strokeDasharray="15 13.8"
        className="stroke-navy"
      />
    </g>
  );
}

/** 아직 안 정한 곳. 옆에서 둥실거린다. */
function QuestionPin() {
  return (
    <g transform="translate(105 -30) scale(.6)">
      <g className="motion-safe:animate-pin-hop">
        <g className="motion-safe:animate-pin-float">
          <g className="motion-safe:animate-pin-turn">
            <path d={PIN} fill="#fff" stroke="#d3cfe0" strokeWidth="6" />
            <circle cy="-184" r="60" fill={SHADE} />
            <path
              d="M-15 -200C-15 -212 -7 -218 2 -218C12 -218 19 -211 19 -202C19 -188 2 -188 2 -175"
              fill="none"
              strokeWidth="11.5"
              strokeLinecap="round"
              className="stroke-navy"
            />
            <circle cx="2" cy="-156" r="7.5" className="fill-navy" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** 모자를 쓰고 양옆을 둘러본다. 고개를 돌리면 핀이 납작해지고 얼굴이 옆으로 간다. */
function HatPin() {
  return (
    <g transform="translate(-75 -5) scale(.86)">
      <g className="motion-safe:animate-pin-sway">
        <g className="motion-safe:animate-pin-look">
          <path d={PIN} fill={CORAL} />
          <circle cy="-184" r="60" fill={CREAM} className="motion-safe:animate-pin-look-plate" />
          <g className="motion-safe:animate-pin-look-face">
            <g transform="translate(0 -184)">
              <Face />
            </g>
          </g>
          <Hat />
        </g>
      </g>
    </g>
  );
}

function Face() {
  return (
    <>
      <ellipse cx="-36" cy="13" rx="10" ry="7" fill={CHEEK} />
      <ellipse cx="36" cy="13" rx="10" ry="7" fill={CHEEK} />
      <g className="fill-navy motion-safe:animate-pin-eyes-open">
        <ellipse cx="-20" cy="-8" rx="7" ry="10.5" />
        <ellipse cx="20" cy="-8" rx="7" ry="10.5" />
      </g>
      <g fill="none" strokeWidth="5.5" strokeLinecap="round" className="stroke-navy">
        <path d="M-29 -4Q-20.5 -18 -12 -4M12 -4Q20.5 -18 29 -4" className="opacity-0 motion-safe:animate-pin-eyes-shut" />
        <path d="M-13 14Q0 29 13 14" />
      </g>
    </>
  );
}

function Hat() {
  return (
    <g transform="translate(-86 -258) rotate(-16.5) scale(.493) translate(-113.5 -101)">
      <path d="M60 134C58 60 98 15 174 13C250 13 291 66 292 131Q292 135 288 136L236 143Z" fill="#3a439a" />
      <ellipse cx="174" cy="11" rx="14" ry="7" className="fill-navy" />
      <path d="M172 17C128 42 107 80 107 132M176 17C214 44 224 92 224 138" fill="none" stroke="#5a63b8" strokeWidth="3" />
      <path
        d="M60 128C100 134 170 140 236 138Q242 139 237 144C200 170 110 176 14 161Q3 159 5 149Q6 143 14 141Z"
        className="fill-navy"
      />
      <rect x="-28" y="-13" width="56" height="26" rx="4" transform="translate(114 100) rotate(4)" fill={CREAM} />
    </g>
  );
}
