import { meltedOutline } from "../model/question-to-pin";
import { between, mix, out, startScene, type Landing } from "../model/start-scene";

const NAVY = "#232a69";
const CORAL = "#fd6958";
const YELLOW = "#fcb943";
const CREAM = "#fff6e6";
const COLORS = { navy: NAVY, coral: CORAL, yellow: YELLOW };
const BURST = ["#ffffff", NAVY, CORAL];

/** 핀과 별은 핀 머리의 반지름이 100이고 아래쪽이 +인 자리로 적혀 있다. */
const PIN =
  "M-100.1 -184A100 100 0 0 1 100.1 -184C100.1 -171 98.4 -158 93.8 -145C89.6 -133.3 82.4 -121.7 75.7 -110C68 -96.7 59.8 -83.3 51 -70C42.1 -56.7 32.9 -43.3 23.9 -30C17.9 -21 11.9 -12 6.4 -3Q0 6 -6.4 -3C-11.9 -12 -17.9 -21 -23.9 -30C-32.9 -43.3 -42.1 -56.7 -51 -70C-59.8 -83.3 -68 -96.7 -75.7 -110C-82.4 -121.7 -89.6 -133.3 -93.8 -145C-98.4 -158 -100.1 -171 -100.1 -184Z";
const STAR = "M0-80C5-28 24-5 76 0C24 5 5 28 0 80C-5 28-24 5-76 0C-24-5-5-28 0-80Z";

/** 이보다 큰 화면에서는 조금 흐리게 그려서 느려지지 않게 한다. */
const MOST_PIXELS = 4e6;

export type View = { width: number; height: number; unit: number; land: Landing };

function picture(name: "smile" | "wink" | "hat") {
  const image = new Image();
  image.src = `/images/start/${name}.svg`;
  return image;
}

/** 시작 애니메이션의 한 장면을 캔버스에 그리는 함수를 만든다. 그릴 수 없는 브라우저면 null이다. */
export function createStartPen(canvas: HTMLCanvasElement) {
  const x = canvas.getContext("2d");
  if (!x) return null;
  const pin = new Path2D(PIN);
  const star = new Path2D(STAR);
  const pictures = { smile: picture("smile"), wink: picture("wink"), hat: picture("hat") };
  let melted = { pin: -1, path: pin };

  function paste(name: keyof typeof pictures, left: number, top: number, width: number, height: number) {
    const image = pictures[name];
    if (image.complete && image.naturalWidth) x!.drawImage(image, left, top, width, height);
  }

  function inside(draw: () => void) {
    x!.save();
    draw();
    x!.restore();
  }

  function circle(radius: number) {
    x!.beginPath();
    x!.arc(0, 0, radius, 0, Math.PI * 2);
  }

  function drawBody({ pose, pin: k, color }: ReturnType<typeof startScene>["body"]) {
    x!.transform(...pose);
    if (k > 0.995) {
      x!.scale(0.01, -0.01);
      x!.fillStyle = CORAL;
      x!.fill(pin);
      return;
    }
    if (melted.pin !== k) {
      const path = new Path2D();
      for (const ring of meltedOutline(k)) {
        ring.forEach((spot) => path.lineTo(...spot));
        path.closePath();
      }
      melted = { pin: k, path };
    }
    x!.fillStyle = COLORS[color];
    x!.fill(melted.path);
  }

  function drawDot({ pose, depth, front, face, wink }: ReturnType<typeof startScene>["dot"]) {
    const near = 0.01 * (1 + 0.12 * Math.max(0, depth));
    x!.transform(...pose);
    x!.scale(near, -near);
    x!.fillStyle = YELLOW;
    circle(mix(30, 60, face));
    if (face < 0.7) {
      x!.strokeStyle = "#fff4e2";
      x!.lineWidth = 12 * (1 - face / 0.7);
      x!.stroke();
    }
    x!.fill();
    x!.fillStyle = CREAM;
    x!.globalAlpha = between((face - 0.2) / 0.5);
    x!.fill();
    x!.globalAlpha = between((face - 0.6) / 0.35);
    if (front) paste(wink ? "wink" : "smile", -60, -60, 120, 120);
  }

  function drawBurst({ x: left, y: top, k, size }: ReturnType<typeof startScene>["burst"]) {
    if (k <= 0 || k >= 1) return;
    const life = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
    for (let i = 0; i < 14; i++)
      inside(() => {
        const angle = (i / 14) * Math.PI * 2 + 0.3;
        const far = size * (1.35 + (0.75 * ((i * 7) % 5)) / 4) * out(k);
        x!.translate(left + Math.cos(angle) * far * 1.15, top + Math.sin(angle) * far - 0.35 * k * k);
        x!.fillStyle = BURST[i % 3];
        if (i % 3 === 0) {
          x!.scale(0.0035 * life, 0.0035 * life);
          x!.fill(star);
          return;
        }
        x!.rotate(angle + k * 2);
        x!.beginPath();
        x!.roundRect(-0.04 * life, -0.09 * life, 0.08 * life, (i % 2 ? 0.18 : 0.08) * life, 0.04 * life);
        x!.fill();
      });
  }

  return (t: number, { width, height, unit, land }: View) => {
    const { body, dot, hat, burst, shadow } = startScene(t, land);
    const sharp = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MOST_PIXELS / (width * height)));
    const [w, h] = [Math.round(width * sharp), Math.round(height * sharp)];
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });

    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, w, h);
    x.setTransform(unit * sharp, 0, 0, -unit * sharp, w / 2, h / 2);

    x.fillStyle = `rgba(35,42,105,${shadow.dark})`;
    x.beginPath();
    x.ellipse(shadow.x, shadow.y, shadow.radius * 0.82, shadow.radius * 0.1, 0, 0, Math.PI * 2);
    x.fill();
    drawBurst(burst);

    const layers = [() => drawBody(body), () => drawDot(dot)];
    if (dot.depth < -0.05) layers.reverse();
    layers.forEach(inside);

    if (hat)
      inside(() => {
        x.globalAlpha = hat.shown;
        x.transform(...body.pose);
        x.scale(0.01, -0.01);
        x.translate(-86 + 25 * hat.fall, -258 - 190 * hat.fall);
        x.rotate(-0.288 + 0.25 * hat.fall);
        x.scale(0.493, 0.493);
        paste("hat", -133.5, -117, 350, 220);
      });
  };
}
