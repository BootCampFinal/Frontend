import { prefersCalm } from "@/shared/lib";
import { at, back, between, END, mix, out, smooth, STILL } from "../model/start-scene";
import { createStartPen, type View } from "./start-pen";

/** 멈춘 그림을 보여 주는 시간(초) */
const STILL_FOR = 1.2;

export type StartParts = Record<"cover" | "wave" | "page" | "front" | "word" | "say" | "then", HTMLElement> & {
  canvas: HTMLCanvasElement;
  letters: SVGGElement[];
};

function measure(): View {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const unit = Math.min(width * 0.178, height * 0.108);
  // 핀이 날아갈 자리. 홈의 사진이 들어갈 오른쪽 위다
  const land = { x: (width * 0.25) / unit, y: (height * 0.36) / unit, size: (height * 0.06) / 2.84 / unit };
  return { width, height, unit, land };
}

function show(element: HTMLElement, opacity: number, transform = "") {
  Object.assign(element.style, { opacity: `${opacity}`, visibility: opacity > 0 ? "visible" : "hidden", transform });
}

/** 캔버스에 그리지 않는 바탕, 글자, 첫 화면을 t초의 모습으로 만든다. */
function arrange(parts: StartParts, t: number, { height, unit }: View) {
  const { wave, page, canvas, word, letters, say, then } = parts;
  const leaving = at(t, 3.02, 3.2);

  const joined = smooth(at(t, 1.62, 1.86));
  then.style.opacity = `${joined}`;
  then.style.transform = `translateY(${(1 - joined) * 60}%)`;
  say.style.fontSize = `${between(unit * 0.34, 6, 26)}px`;
  say.style.top = `${height / 2 + unit * mix(1.35, 2.72, smooth(at(t, 1.85, 2.15)))}px`;
  show(say, at(t, 0.3, 0.5) * (1 - leaving), `translateY(${(1 - out(at(t, 0.3, 0.6))) * 12}px)`);

  word.style.top = `${height / 2 + 1.3 * unit}px`;
  word.style.width = `${2.4 * unit}px`;
  show(word, t > 1.9 ? 1 - leaving : 0);
  letters.forEach((letter, i) => {
    const k = at(t, 1.92 + i * 0.08, 2.2 + i * 0.08);
    letter.style.opacity = `${between(k * 3)}`;
    letter.setAttribute("transform", `translate(0 ${(1 - back(k)) * 220})`);
  });

  wave.style.clipPath = `circle(${out(at(t, 1.6, 2.05)) * 125}% at 50% ${50 - ((unit * 1.05) / height) * 100}%)`;

  // 첫 화면은 올라오기 전까지 덮개 뒤에 있다
  const rise = out(at(t, 3.05, 3.6));
  page.parentElement!.style.zIndex = rise > 0 ? "50" : "";
  page.style.transform = rise > 0 && rise < 1 ? `translateY(${(1 - rise) * height}px)` : "";
  canvas.style.opacity = `${1 - at(t, 3.5, 3.86)}`;
}

/** 시작 애니메이션을 튼다. 끝나거나, 누르거나, 그릴 수 없으면 done을 부른다. 돌려주는 함수는 바로 치운다. */
export function playStart(parts: StartParts, done: () => void) {
  const { cover, page, front, canvas } = parts;
  const root = cover.parentElement!; // 아이폰 사파리는 window에만 단 click을 보내지 않을 때가 있다
  let frame = 0;

  function clear() {
    cancelAnimationFrame(frame);
    root.removeEventListener("click", finish, true);
    window.removeEventListener("keydown", finish, true);
    cover.hidden = front.hidden = true;
    page.style.transform = page.parentElement!.style.zIndex = "";
  }

  function finish() {
    clear();
    done();
  }

  root.addEventListener("click", finish, true);
  window.addEventListener("keydown", finish, true);
  cover.hidden = front.hidden = false;

  const calm = prefersCalm();
  const end = calm ? STILL_FOR : END;
  let pen: ReturnType<typeof createStartPen> | undefined;
  let t = 0;
  let last = performance.now();

  function step(now: number) {
    // 다른 탭에 다녀와도 건너뛰지 않고 이어서 보여 준다
    t += between((now - last) / 1000, 0, 0.12);
    last = now;
    try {
      pen ??= createStartPen(canvas);
      if (!pen || t >= end) return finish();
      const view = measure();
      arrange(parts, calm ? STILL : t, view);
      pen(calm ? STILL : t, view);
    } catch {
      // 그리지 못해도 첫 화면은 보여야 한다
      return finish();
    }
    frame = requestAnimationFrame(step);
  }
  frame = requestAnimationFrame(step);
  return clear;
}
