import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import Home from "@/app/page";

test("첫 화면에 서비스 이름이 보인다", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: "미정(美定)" })).toBeInTheDocument();
});
