import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { COVER_EARLY } from "../model/start-seen";
import { StartAnimation } from "./start-animation";

/** jsdom은 그림을 그리지 못한다. 무엇을 불러도 받아 주는 붓을 준다. */
const brush = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D;

beforeEach(() => {
  sessionStorage.clear();
  vi.useFakeTimers();
  vi.stubGlobal("Path2D", class { lineTo() {} closePath() {} });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(brush as never);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const page = (
  <StrictMode>
    <StartAnimation onEnd={() => {}}>
      <button type="button">회의실</button>
    </StartAnimation>
  </StrictMode>
);
const part = (name: string) => document.querySelector<HTMLElement>(`[data-part=${name}]`)!;
const playing = () => !part("cover").hidden && !part("front").hidden;
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

test("시작 애니메이션이 나오고, 글이 이어진 뒤 끝나면 사라진다", () => {
  render(page);
  wait(1000);
  expect(playing()).toBe(true);
  expect(part("say")).toBeVisible();
  expect(part("then")).toHaveStyle({ opacity: 0 });
  expect(part("word")).not.toBeVisible();
  wait(1500);
  expect(part("then")).toHaveStyle({ opacity: 1 });
  expect(part("word")).toBeVisible();
  wait(2000);
  expect(playing()).toBe(false);
  expect(screen.getByRole("button", { name: "회의실" })).toBeVisible();
  expect(part("page").style.transform).toBe("");
});

test("같은 탭에서 다시 열면 나오지 않는다", () => {
  render(page).unmount();
  render(page);
  expect(playing()).toBe(false);
});

test.each([
  ["덮개를 누르면", () => fireEvent.click(part("cover"))],
  ["올라오는 첫 화면을 누르면", () => fireEvent.click(part("page"))],
  ["키를 누르면", () => fireEvent.keyDown(document.body, { key: "Tab" })],
])("%s 바로 건너뛴다", (_, skip) => {
  render(page);
  wait(500);
  expect(playing()).toBe(true);
  skip();
  expect(playing()).toBe(false);
  wait(1000);
  expect(playing()).toBe(false);
});

test("「움직임 줄이기」를 켜면 멈춘 그림을 잠깐 보여 준다", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  render(page);
  wait(100);
  const still = document.body.innerHTML;
  wait(900);
  expect(playing()).toBe(true);
  expect(document.body.innerHTML).toBe(still);
  wait(500);
  expect(playing()).toBe(false);
});

test("그릴 수 없는 브라우저에서는 바로 첫 화면이 보인다", () => {
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
  render(page);
  wait(100);
  expect(playing()).toBe(false);
});

test("저장을 막아 둔 브라우저에서는 나오지 않는다", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("막힘");
  });
  render(page);
  expect(playing()).toBe(false);
});

test("스크립트가 늦으면 5초 뒤에 덮개를 걷고, 늦게 와도 보여 주지 않는다", () => {
  const root = document.body.appendChild(document.createElement("div"));
  root.innerHTML = '<div data-part="cover" hidden></div>';
  const script = root.appendChild(document.createElement("script"));
  vi.spyOn(document, "currentScript", "get").mockReturnValue(script);
  new Function(COVER_EARLY)();
  expect(part("cover").hidden).toBe(false);
  wait(5000);
  expect(part("cover")).toHaveProperty("hidden", true);
  expect(part("cover").dataset.start).toBe("late");
  root.remove();
});
