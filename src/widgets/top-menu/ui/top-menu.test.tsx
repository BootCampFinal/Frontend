import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { TopMenu } from "./top-menu";

const path = vi.hoisted(() => ({ now: "/rooms" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.now }));

function open(now: string) {
  path.now = now;
  render(
    <TopMenu>
      <button type="button">로그아웃</button>
    </TopMenu>,
  );
}

const link = (name: string) => screen.getByRole("link", { name });

test("로고와 「내 회의실」은 목록으로, 「새 회의실」은 만들기로 간다", () => {
  open("/rooms");
  expect(link("미정")).toHaveAttribute("href", "/rooms");
  expect(link("내 회의실")).toHaveAttribute("href", "/rooms");
  expect(link("새 회의실")).toHaveAttribute("href", "/rooms/new");
});

test.each(["/rooms", "/rooms/new"])("%s에서는 「내 회의실」만 지금 화면으로 표시한다", (now) => {
  open(now);
  const marked = screen.getAllByRole("link").filter((each) => each.hasAttribute("aria-current"));
  expect(marked).toEqual([link("내 회의실")]);
});

test("다른 화면에서는 「내 회의실」을 지금 화면으로 표시하지 않는다", () => {
  open("/me");
  expect(link("내 회의실")).not.toHaveAttribute("aria-current");
});

test("아직 화면이 없는 메뉴는 보이지 않는다", () => {
  open("/rooms");
  expect(screen.getAllByRole("link").map((each) => each.textContent || "로고")).toEqual(["로고", "내 회의실", "새 회의실"]);
  expect(screen.queryByText(/홈|지도|추천 축제|설정|검색/)).not.toBeInTheDocument();
});

test("탭 키로 왼쪽부터 차례로 옮겨 다닌다", async () => {
  open("/rooms");
  const stops = [link("미정"), link("내 회의실"), link("새 회의실"), screen.getByRole("button", { name: "로그아웃" })];
  for (const stop of stops) {
    await userEvent.tab();
    expect(stop).toHaveFocus();
  }
});
