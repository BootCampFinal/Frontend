import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { forgetReturn, recallReturn } from "../model/return-memory";
import { SocialLogin } from "./social-login";

beforeEach(() => {
  sessionStorage.clear();
  vi.useRealTimers();
});

const link = (name: RegExp) => screen.getByRole("link", { name });

/** 누르면 화면을 옮기는지 돌려준다. jsdom은 다른 주소로 가지 못한다. */
function press(target: HTMLElement, keys = {}) {
  let moved = false;
  const watch = (event: Event) => {
    moved = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener("click", watch, { once: true });
  fireEvent.click(target, keys);
  return moved;
}

function open() {
  render(
    <SocialLogin returnTo="/i/Xk3v9Qp2">
      <a href="/login">이메일로 시작하기</a>
    </SocialLogin>,
  );
}

test.each([
  ["카카오", "kakao"],
  ["구글", "google"],
])("%s 버튼은 돌아갈 주소를 적어 두고 서버의 로그인 주소로 화면을 옮긴다", (name, id) => {
  open();
  const button = link(new RegExp(name));
  expect(button).toHaveTextContent(`${name}로 시작하기`);
  expect(button).toHaveAttribute("href", `/oauth2/authorization/${id}`);
  expect(press(button)).toBe(true);
  expect(recallReturn()).toBe("/i/Xk3v9Qp2");
});

test("옮겨 가는 동안에는 두 번 떠나지 않고 다른 방법도 누를 수 없다", () => {
  open();
  const kakao = link(/카카오/);
  press(kakao);
  expect(kakao).toHaveTextContent("카카오로 이동하는 중…");
  expect(press(kakao)).toBe(false);
  expect(screen.getByText("구글로 시작하기").closest("a")).toHaveAttribute("inert");
  expect(screen.getByText("이메일로 시작하기").parentElement).toHaveAttribute("inert");
});

test("카카오 화면에서 「뒤로」를 눌러 돌아오면 다시 누를 수 있다", () => {
  open();
  press(link(/카카오/));
  fireEvent(window, new Event("pageshow"));
  expect(link(/카카오/)).toHaveTextContent("카카오로 시작하기");
  expect(press(link(/구글/))).toBe(true);
});

test("새 탭으로 열면 이 화면은 그대로다", () => {
  open();
  press(link(/카카오/), { ctrlKey: true });
  expect(link(/카카오/)).toHaveTextContent("카카오로 시작하기");
  expect(recallReturn()).toBeUndefined();
});

test("적어 둔 주소는 10분이 지나거나 지우면 쓰지 않는다", () => {
  vi.useFakeTimers();
  open();
  press(link(/카카오/));
  vi.advanceTimersByTime(9 * 60_000);
  expect(recallReturn()).toBe("/i/Xk3v9Qp2");
  vi.advanceTimersByTime(60_000);
  expect(recallReturn()).toBeUndefined();
  fireEvent(window, new Event("pageshow"));
  press(link(/카카오/));
  forgetReturn();
  expect(recallReturn()).toBeUndefined();
});

test("저장된 주소가 우리 사이트 밖이면 회의실 목록으로 바꾼다", () => {
  sessionStorage.setItem("mijeong:return-to", `${Date.now()} //evil.example`);
  expect(recallReturn()).toBe("/rooms");
});

test("저장을 막아 둔 브라우저에서도 떠날 수 있다", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("막힘");
  });
  open();
  expect(press(link(/카카오/))).toBe(true);
  vi.restoreAllMocks();
});
