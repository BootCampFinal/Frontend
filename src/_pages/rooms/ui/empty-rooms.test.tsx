import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { EmptyRooms } from "./empty-rooms";

test("회의실이 없으면 안내와 만들기 버튼이 보인다", () => {
  render(<EmptyRooms />);
  expect(screen.getByRole("heading", { name: "아직 회의실이 없어요" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "첫 회의실 만들기" })).toHaveAttribute("href", "/rooms/new");
});

test("핀 그림은 화면 읽기 프로그램이 건너뛴다", () => {
  const { container } = render(<EmptyRooms />);
  for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("aria-hidden", "true");
});
