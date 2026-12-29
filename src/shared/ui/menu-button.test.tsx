import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { expect, test, vi } from "vitest";
import { MenuButton } from "./menu-button";

test("개발 모드에서도 메뉴가 열린 채로 있고, Esc로 닫힌다", async () => {
  // 브라우저는 close 이벤트를 나중에 보낸다
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function (this: HTMLDialogElement) {
    this.open = false;
    setTimeout(() => this.dispatchEvent(new Event("close")));
  });
  const pause = () => act(() => new Promise((done) => setTimeout(done, 20)));
  render(<MenuButton label="태종대 메뉴" items={[{ label: "일정에서 빼기", icon: "trash", onPick: vi.fn() }]} side="left" below={12} />, {
    wrapper: StrictMode,
  });
  await userEvent.click(screen.getByRole("button", { name: "태종대 메뉴" }));
  await pause();
  const menu = screen.getByRole<HTMLDialogElement>("dialog", { name: "태종대 메뉴" });
  menu.close(); // 브라우저가 Esc를 받아 하는 일
  await pause();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
