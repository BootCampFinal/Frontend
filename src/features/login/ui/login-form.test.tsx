import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { LoginForm } from "./login-form";

const login = () => userEvent.click(screen.getByRole("button", { name: "이메일로 로그인" }));

test("빈 채로 누르면 두 칸 모두 안내가 나오고 첫 칸으로 간다", async () => {
  render(<LoginForm />);
  await login();
  expect(screen.getByLabelText("이메일")).toHaveAccessibleDescription("이메일을 적어 주세요.");
  expect(screen.getByLabelText("비밀번호")).toHaveAccessibleDescription("비밀번호를 적어 주세요.");
  expect(screen.getByLabelText("이메일")).toHaveFocus();
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

test("다 적고 엔터를 누르면 통과한다", async () => {
  render(<LoginForm />);
  await userEvent.type(screen.getByLabelText("이메일"), "younghee@example.com");
  await userEvent.type(screen.getByLabelText("비밀번호"), "travel2027{Enter}");
  expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
});

test("회원가입으로 갈 수 있다", () => {
  render(<LoginForm />);
  expect(screen.getByRole("link", { name: "회원가입" })).toHaveAttribute("href", "/signup");
});
