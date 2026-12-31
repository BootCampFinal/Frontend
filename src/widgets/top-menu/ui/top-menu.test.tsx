import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TopMenu } from "./top-menu";

const path = vi.hoisted(() => ({ now: "/rooms" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.now }));

function open(now: string, guest?: boolean) {
  path.now = now;
  render(<TopMenu guest={guest}>영희</TopMenu>);
}

const link = (name: string) => screen.getByRole("link", { name });

test("로고와 「홈」은 첫 주소로, 「내 회의실」은 목록으로, 「새 회의실」은 만들기로 간다", () => {
  open("/rooms");
  expect(link("미정")).toHaveAttribute("href", "/");
  expect(link("홈")).toHaveAttribute("href", "/");
  expect(link("내 회의실")).toHaveAttribute("href", "/rooms");
  expect(link("새 회의실")).toHaveAttribute("href", "/rooms/new");
  expect(link("내 정보")).toHaveAttribute("href", "/me");
});

test.each([
  ["/", "홈"],
  ["/rooms", "내 회의실"],
  ["/rooms/new", "내 회의실"],
])("%s에서는 「%s」만 지금 화면으로 표시한다", (now, name) => {
  open(now);
  const marked = screen.getAllByRole("link").filter((each) => each.hasAttribute("aria-current"));
  expect(marked).toEqual([link(name)]);
});

test("다른 화면에서는 「내 회의실」을 지금 화면으로 표시하지 않는다", () => {
  open("/me");
  expect(link("내 회의실")).not.toHaveAttribute("aria-current");
  expect(link("내 정보")).toHaveAttribute("aria-current", "page");
});

test("로그인하지 않았으면 「홈」과 「로그인」만 보인다", () => {
  open("/", true);
  expect(screen.getAllByRole("link").map((each) => each.textContent)).toEqual(["", "홈", "로그인"]);
  expect(link("로그인")).toHaveAttribute("href", "/login");
  expect(screen.queryByText("영희")).not.toBeInTheDocument();
});

test("아직 화면이 없는 메뉴는 보이지 않는다", () => {
  open("/rooms");
  expect(screen.getAllByRole("link").map((each) => each.textContent)).toEqual(["", "홈", "내 회의실", "새 회의실", ""]);
  expect(screen.queryByText(/지도|추천 축제|검색/)).not.toBeInTheDocument();
});

test("탭 키로 왼쪽부터 차례로 옮겨 다닌다", async () => {
  open("/rooms");
  const stops = [link("미정"), link("홈"), link("내 회의실"), link("새 회의실"), link("내 정보")];
  for (const stop of stops) {
    await userEvent.tab();
    expect(stop).toHaveFocus();
  }
});
