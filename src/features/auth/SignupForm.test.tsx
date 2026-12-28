import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { SignupForm } from "./SignupForm";

const good = {
  이메일: "younghee@example.com",
  비밀번호: "travel2027",
  "비밀번호 한 번 더": "travel2027",
  닉네임: "영희",
};
const button = () => screen.getByRole("button", { name: "가입하고 시작하기" });

async function signUp(changed: Partial<typeof good> = {}) {
  render(<SignupForm />);
  for (const [label, text] of Object.entries({ ...good, ...changed })) {
    await userEvent.type(screen.getByLabelText(label), text);
  }
  await userEvent.click(button());
}

function expectOnlyError(label: string, message: string) {
  expect(screen.getByLabelText(label)).toHaveAccessibleDescription(message);
  expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(1);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
}

const expectPassed = () => {
  expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
  expect(screen.getByRole("status")).not.toBeEmptyDOMElement();
};

test.each(["영", "가나다라마바사아자차카"])("t01 t03 닉네임이 1자나 11자면 안내한다: %s", async (nickname) => {
  await signUp({ 닉네임: nickname });
  expectOnlyError("닉네임", "2자에서 10자까지 적어 주세요.");
});

test.each(["영희", "가나다라마바사아자차"])("t02 닉네임이 2자나 10자면 통과한다: %s", async (nickname) => {
  await signUp({ 닉네임: nickname });
  expectPassed();
});

test("t04 비밀번호가 7자면 안내하고 8자면 통과한다", async () => {
  await signUp({ 비밀번호: "travel2", "비밀번호 한 번 더": "travel2" });
  expectOnlyError("비밀번호", "8자 이상 적어 주세요.");
  await userEvent.type(screen.getByLabelText("비밀번호"), "0");
  await userEvent.type(screen.getByLabelText("비밀번호 한 번 더"), "0");
  await userEvent.click(button());
  expectPassed();
});

test("비밀번호 두 개가 다르면 안내한다", async () => {
  await signUp({ "비밀번호 한 번 더": "travel2028" });
  expectOnlyError("비밀번호 한 번 더", "위에 적은 비밀번호와 달라요.");
});

test("이메일 모양이 아니면 안내하고, 고치면 바로 사라진다", async () => {
  await signUp({ 이메일: "younghee" });
  expectOnlyError("이메일", "이메일 주소를 다시 확인해 주세요.");
  await userEvent.type(screen.getByLabelText("이메일"), "@example.com");
  expect(screen.getByLabelText("이메일")).toBeValid();
});

test("다 적기 전에는 가입 버튼을 누를 수 없다", async () => {
  render(<SignupForm />);
  expect(button()).toBeDisabled();
  for (const [label, text] of Object.entries(good)) await userEvent.type(screen.getByLabelText(label), text);
  expect(button()).toBeEnabled();
});
