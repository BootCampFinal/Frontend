import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { HomePage } from "./home-page";

test("첫 화면에 서비스 이름이 보인다", () => {
  render(<HomePage />);
  expect(screen.getByRole("heading", { name: "미정(美定)" })).toBeInTheDocument();
});
