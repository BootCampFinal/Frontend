/**
 * 시작 애니메이션의 장면. t초에 무엇이 어디에 있는지만 셈하고, 그리기는 ui/start-pen이 한다.
 * 시간과 크기는 팀이 만든 아티팩트 「미정 이펙트」의 「물음표가 핀으로 (이전 버전)」에서 그대로 가져왔다.
 * 길이 단위는 핀 머리의 반지름, 자리의 원점은 화면 가운데이고 위쪽이 +다.
 */
export const END = 4.1;
/** 「움직임 줄이기」를 켠 사람에게 보여 줄 때 */
export const STILL = 2.95;

export const between = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
/** a초에 0, b초에 1 */
export const at = (t: number, a: number, b: number) => between((t - a) / (b - a));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => k * k * (3 - 2 * k);
export const out = (k: number) => 1 - (1 - k) ** 3;
export const back = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const hop = (k: number) => 4 * k * (1 - k);
/** 젤리처럼 출렁이다 멈춘다. */
const jelly = (t: number, from: number, size: number, speed = 17, fade = 6.5) =>
  t < from ? 0 : size * Math.exp(-(t - from) * fade) * Math.cos((t - from) * speed);

type Point = { x: number; y: number };
/** 핀이 마지막에 날아가 앉을 자리. size는 핀의 크기다. */
export type Landing = Point & { size: number };
/** 캔버스 transform에 그대로 넣는 값. 앞에서 넷은 돌고 눌린 모양, 뒤 둘은 자리다. */
export type Pose = [number, number, number, number, number, number];

export type StartScene = ReturnType<typeof startScene>;

/** 좌우로 돌기, 끄덕이기, 기울기를 합친 3x3 행렬 */
function turn(yaw: number, pitch: number, roll: number) {
  const [a, b, c, d, e, f] = [yaw, pitch, roll].flatMap((angle) => [Math.cos(angle), Math.sin(angle)]);
  return [e * a - f * d * b, -f * c, e * b + f * d * a, f * a + e * d * b, e * c, f * b - e * d * a, -c * b, d, c * a];
}

export function startScene(t: number, land: Landing) {
  const floor = -0.75;
  const jump = at(t, 1.12, 1.66);
  const flight = at(t, 3.12, 3.75);
  const fly = smooth(flight);

  const squash =
    (t < 1 ? jelly(t, 0.3, -0.2) : 0) - 0.24 * Math.sin(Math.PI * at(t, 0.94, 1.16)) + jelly(t, 1.66, -0.26) + 0.1 * hop(jump);
  const size = mix(Math.max(back(at(t, 0, 0.38)), 0.001), land.size, fly);
  const wide = size * (1 - squash * 0.55);
  const tall = size * (1 + squash);

  const x = mix(0, land.x, fly);
  const y = mix(floor + 1.15 * hop(jump) + 0.5 * hop(at(t, 0.05, 0.42)), land.y, fly) + hop(flight) * (1 - fly * 0.6);
  const yaw = -0.35 * (1 - at(t, 0, 0.5)) + Math.PI * 2 * smooth(at(t, 1.1, 1.66)) + jelly(t, 1.66, 0.16, 9, 4);
  const tilt =
    0.26 * smooth(at(t, 0.48, 0.66)) * (1 - smooth(at(t, 0.92, 1.08))) +
    0.1 * smooth(at(t, 2.15, 2.35)) * (1 - smooth(at(t, 2.85, 3.1)));

  const body = turn(yaw, 0.04, -tilt);
  const pose = (m: number[], px: number, py: number): Pose => [m[0] * wide, m[3] * wide, m[1] * tall, m[4] * tall, px, py];
  /** 핀 끝에서 몸을 따라 위로 height만큼 올라간 곳 */
  const along = (height: number) => [x + body[1] * height * tall, y + body[4] * height * tall, body[7] * height * tall];

  // 물음표의 점이 뛰어올라 얼굴이 된다
  const leap = at(t, 1.14, 1.6);
  const [from, to] = [along(0.3), along(1.8)];
  const lift = Math.sin(Math.PI * leap);
  const [dotX, dotY, dotDepth] = [0.5, 0.35, 1.25].map((far, i) => mix(from[i], to[i], smooth(leap)) + far * lift);
  const dotTurn = leap < 1 ? turn(0, 0, -tilt) : body;
  const face = smooth(at(t, 1.34, 1.62));

  return {
    body: {
      pose: pose(body, x, y),
      tall,
      /** 0이면 물음표, 1이면 핀 */
      pin: smooth(between((smooth(at(t, 1.2, 1.5)) - 0.15) / 0.7)),
      color: body[8] < 0 ? ("yellow" as const) : t > 1.38 ? ("coral" as const) : ("navy" as const),
    },
    dot: {
      pose: pose(dotTurn, dotX, dotY + 0.04 * face * tall),
      depth: dotDepth,
      front: dotTurn[8] > 0,
      /** 0이면 점, 1이면 얼굴 */
      face,
      wink: Math.sin(Math.PI * at(t, 2.42, 2.78)) > 0.3,
    },
    hat: t > 1.72 && t < 3.86 ? { shown: at(t, 1.72, 1.8), fall: 1 - at(t, 1.76, 2.02) ** 3 } : null,
    burst: { x: 0, y: floor + 1.7, k: at(t, 1.6, 2.35), size: 1.15 },
    shadow: {
      x,
      y: (y > floor - 0.01 && fly < 0.01 ? floor : y) - 0.1,
      radius: 0.95 * size * (1 - 0.35 * hop(jump)),
      dark: Math.min(0.16, 0.15 * at(t, 0.05, 0.3) * (1 - 0.55 * hop(jump)) * (1 - at(t, 3.12, 3.25))),
    },
  };
}
