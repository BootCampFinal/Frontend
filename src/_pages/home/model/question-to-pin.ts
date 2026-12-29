/**
 * 물음표에서 핀으로 녹듯이 바뀌는 모양의 테두리.
 * 두 모양까지의 거리를 섞고, 거리가 0인 곳을 이으면 그 사이의 모양이 된다.
 */
type Spot = [x: number, y: number];

/** 물음표의 가운데 선 [x, y, 굵기]. 아티팩트의 값이다. */
const QUESTION = [
  [-0.618, 2.243, 0.303], [-0.597, 2.34, 0.302], [-0.558, 2.431, 0.301], [-0.505, 2.515, 0.299], [-0.439, 2.589, 0.297],
  [-0.362, 2.651, 0.295], [-0.275, 2.698, 0.293], [-0.182, 2.732, 0.292], [-0.085, 2.752, 0.291], [0.014, 2.757, 0.291],
  [0.113, 2.749, 0.291], [0.209, 2.727, 0.291], [0.302, 2.691, 0.292], [0.388, 2.642, 0.293], [0.465, 2.58, 0.295],
  [0.529, 2.504, 0.297], [0.578, 2.418, 0.299], [0.612, 2.325, 0.3], [0.632, 2.228, 0.302], [0.637, 2.129, 0.303],
  [0.625, 2.031, 0.302], [0.595, 1.937, 0.301], [0.549, 1.849, 0.297], [0.49, 1.769, 0.294], [0.424, 1.696, 0.291],
  [0.352, 1.627, 0.289], [0.277, 1.562, 0.288], [0.203, 1.496, 0.289], [0.135, 1.424, 0.291], [0.079, 1.343, 0.293],
  [0.039, 1.252, 0.294], [0.017, 1.155, 0.294], [0.007, 1.057, 0.293],
];

const LEFT = -1.7;
const BOTTOM = -0.75;
const STEP = 0.034;
const COLUMNS = 101;
const ROWS = 116;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (a: number, b: number, value: number) => {
  const k = clamp((value - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** 물음표까지의 거리. 안쪽은 음수다. */
function toQuestion(x: number, y: number) {
  let nearest = Infinity;
  for (let i = 1; i < QUESTION.length; i++) {
    const [ax, ay, ar] = QUESTION[i - 1];
    const [bx, by, br] = QUESTION[i];
    const [dx, dy] = [bx - ax, by - ay];
    const k = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
    nearest = Math.min(nearest, Math.hypot(x - ax - dx * k, y - ay - dy * k) - (ar + (br - ar) * k) - 0.01);
  }
  return nearest;
}

/** 핀까지의 거리. 핀 끝이 원점, 머리 가운데가 (0, 1.84)다. */
function toPin(px: number, py: number) {
  const [high, tip] = [1.828, 0.045];
  const [x, y] = [Math.abs(px), py - 0.012];
  const b = (tip - 1) / high;
  const a = Math.sqrt(1 - b * b);
  const k = a * y - b * x;
  let distance = x * a + y * b - tip;
  if (k < 0) distance = Math.hypot(x, y) - tip;
  else if (k > a * high) distance = Math.hypot(x, y - high) - 1;
  return distance - 0.035 * smoothstep(0, 0.9, y) * (1 - smoothstep(0.9, 1.9, y));
}

const spotOf = (index: number): Spot => [LEFT + (index % COLUMNS) * STEP, BOTTOM + Math.floor(index / COLUMNS) * STEP];

let question: number[] | undefined;

/** pin이 0이면 물음표, 1이면 핀. 테두리마다 점을 차례로 준다. */
export function meltedOutline(pin: number) {
  question ??= Array.from({ length: COLUMNS * ROWS }, (_, i) => toQuestion(...spotOf(i)));
  const distance = question.map((far, i) => {
    if (pin === 0) return far;
    const [x, y] = spotOf(i);
    return far + (Math.max(toPin(x + 0.004 * pin, y + 0.028 * pin), -0.3) - far) * pin;
  });
  return outlines(distance);
}

/** 모눈의 변에서 거리가 0이 되는 곳을 찾아, 칸마다 나간 변에서 들어온 변으로 이어 고리를 만든다. */
function outlines(distance: number[]) {
  const next = new Map<string, string>();
  const spots = new Map<string, Spot>();
  for (let row = 0; row < ROWS - 1; row++)
    for (let column = 0; column < COLUMNS - 1; column++) {
      const i = row * COLUMNS + column;
      const corners = [i, i + 1, i + COLUMNS + 1, i + COLUMNS];
      const crossings = corners.flatMap((from, side) => {
        const to = corners[(side + 1) % 4];
        if (distance[from] < 0 === distance[to] < 0) return [];
        const [low, high] = from < to ? [from, to] : [to, from];
        const key = `${low}-${high}`;
        if (!spots.has(key)) {
          const k = distance[low] / (distance[low] - distance[high]);
          const [a, b] = [spotOf(low), spotOf(high)];
          spots.set(key, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
        }
        return [{ key, leaving: distance[from] < 0 }];
      });
      crossings.forEach(({ key, leaving }, n) => {
        if (leaving) next.set(key, crossings[(n + 1) % crossings.length].key);
      });
    }

  const rings: Spot[][] = [];
  while (next.size) {
    const ring: Spot[] = [];
    let key = next.keys().next().value;
    while (key !== undefined && next.has(key)) {
      ring.push(spots.get(key)!);
      const following = next.get(key);
      next.delete(key);
      key = following;
    }
    rings.push(ring);
  }
  return rings;
}
