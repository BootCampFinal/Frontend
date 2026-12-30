import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { HomePage } from "./home-page";

const router = vi.hoisted(() => ({ replace: vi.fn(), prefetch: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  sessionStorage.clear();
  router.replace.mockReset();
  vi.useFakeTimers();
  vi.stubGlobal("Path2D", class { lineTo() {} closePath() {} });
  // jsdom은 그림을 그리지 못한다. 무엇을 불러도 받아 주는 붓을 준다
  const brush = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(brush as never);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

test("시작 애니메이션이 끝난 뒤에 내 회의실로 한 번 보낸다", () => {
  render(<HomePage />);
  expect(screen.getByRole("heading", { name: "미정(美定)" })).toBeInTheDocument();
  wait(3000);
  expect(router.replace).not.toHaveBeenCalled();
  wait(2000);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
});

test("애니메이션을 건너뛰면 바로 보낸다", () => {
  render(<HomePage />);
  wait(500);
  fireEvent.keyDown(document.body, { key: "Enter" });
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
});

test("이 탭에서 이미 봤으면 애니메이션 없이 바로 보낸다", () => {
  render(<HomePage />).unmount();
  expect(router.replace).not.toHaveBeenCalled();
  render(<HomePage />);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
});
