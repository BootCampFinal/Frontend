import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { RoomLoadFailed, RoomNotFound } from "./notices";

const toRooms = () => screen.getByRole("link", { name: "내 회의실로 가기" });
const retryButton = () => screen.queryByRole("button", { name: "다시 불러오기" });

test("없는 회의실 안내에서는 내 회의실로만 갈 수 있다", () => {
  render(<RoomNotFound />);
  expect(screen.getByRole("alert")).toHaveTextContent("들어갈 수 없는 회의실입니다");
  expect(toRooms()).toHaveAttribute("href", "/rooms");
  expect(retryButton()).not.toBeInTheDocument();
});

test("불러오지 못한 안내에서는 다시 불러오거나 내 회의실로 갈 수 있다", async () => {
  const retry = vi.fn();
  render(<RoomLoadFailed onRetry={retry} />);
  expect(toRooms()).toHaveAttribute("href", "/rooms");
  await userEvent.click(retryButton()!);
  expect(retry).toHaveBeenCalledOnce();
});
