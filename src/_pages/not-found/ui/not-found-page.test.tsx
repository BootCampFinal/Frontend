import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { NotFoundPage } from "./not-found-page";

test("없는 주소를 열면 까닭을 알리고 첫 화면으로 돌아가게 한다", () => {
  render(<NotFoundPage />);
  expect(screen.getByRole("heading", { name: "없는 화면이에요" })).toBeInTheDocument();
  expect(screen.getByRole("alert")).toHaveTextContent("주소가 바뀌었거나 잘못 적힌 것 같아요.");
  expect(screen.getByRole("link", { name: "홈으로 가기" })).toHaveAttribute("href", "/");
});
