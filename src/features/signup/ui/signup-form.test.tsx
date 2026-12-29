import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, sentBody, server, younghee } from "@/shared/lib/fake-server";
import { SignupForm } from "./signup-form";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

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
  expect(screen.getByLabelText(label)).toHaveFocus();
  expect(router.replace).not.toHaveBeenCalled();
}

const expectPassed = () => {
  expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
  expect(calls()).toEqual(["POST /api/auth/signup"]);
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
};

test.each(["영", "가나다라마바사아자차카"])("t01 t03 닉네임이 1자나 11자면 안내한다: %s", async (nickname) => {
  await signUp({ 닉네임: nickname });
  expectOnlyError("닉네임", "2자에서 10자까지 적어 주세요.");
});

test.each(["영희", "가나다라마바사아자차"])("t02 닉네임이 2자나 10자면 통과한다: %s", async (nickname) => {
  accept({ ...younghee, nickname });
  await signUp({ 닉네임: nickname });
  expectPassed();
});

test("t04 비밀번호가 7자면 안내하고 8자면 통과한다", async () => {
  await signUp({ 비밀번호: "travel2", "비밀번호 한 번 더": "travel2" });
  expectOnlyError("비밀번호", "8자 이상 적어 주세요.");
  expect(server).not.toHaveBeenCalled();
  accept(younghee);
  await userEvent.type(screen.getByLabelText("비밀번호"), "0");
  await userEvent.type(screen.getByLabelText("비밀번호 한 번 더"), "0");
  await userEvent.click(button());
  expectPassed();
});

test.each([
  ["영문 73자", "a".repeat(73), "a".repeat(72)],
  ["한글 25자", "가".repeat(25), "가".repeat(24)],
])("비밀번호가 72바이트를 넘으면 안내하고 줄이면 통과한다: %s", async (_, long, longest) => {
  await signUp({ 비밀번호: long, "비밀번호 한 번 더": long });
  expectOnlyError("비밀번호", "너무 길어요. 영문과 숫자는 72자, 한글은 24자까지 돼요.");
  expect(server).not.toHaveBeenCalled();
  accept(younghee);
  await userEvent.type(screen.getByLabelText("비밀번호"), "{Backspace}");
  await userEvent.type(screen.getByLabelText("비밀번호 한 번 더"), "{Backspace}");
  await userEvent.click(button());
  expectPassed();
  expect(sentBody().password).toBe(longest);
});

test("이모지도 서버처럼 한 글자로 센다: 10자 닉네임은 통과한다", async () => {
  accept(younghee);
  await signUp({ 닉네임: "가나다라마바사아자🏝" });
  expectPassed();
});

test("이모지도 서버처럼 한 글자로 센다: 이모지 하나는 닉네임이 안 된다", async () => {
  await signUp({ 닉네임: "🏝" });
  expectOnlyError("닉네임", "2자에서 10자까지 적어 주세요.");
});

test("이모지도 서버처럼 한 글자로 센다: 이모지 7개는 비밀번호가 안 된다", async () => {
  await signUp({ 비밀번호: "🏝".repeat(7), "비밀번호 한 번 더": "🏝".repeat(7) });
  expectOnlyError("비밀번호", "8자 이상 적어 주세요.");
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

test("비밀번호 확인 칸은 서버로 보내지 않는다", async () => {
  accept(younghee);
  await signUp({ 닉네임: " 영희 " });
  expect(sentBody()).toEqual({ email: "younghee@example.com", password: "travel2027", nickname: "영희" });
});

test("t05 이미 가입한 이메일이면 이메일 칸에 알리고, 고치면 사라진다", async () => {
  refuse(409, "CONFLICT");
  await signUp();
  expectOnlyError("이메일", "이미 가입한 이메일이에요.");
  await userEvent.type(screen.getByLabelText("이메일"), "k");
  expect(screen.getByLabelText("이메일")).toBeValid();
});

test("서버가 닉네임을 거절하면 닉네임 칸에 알린다", async () => {
  refuse(400, "INVALID_INPUT", [{ field: "nickname", reason: "서버 문구" }]);
  await signUp();
  expectOnlyError("닉네임", "2자에서 10자까지 적어 주세요.");
});

test("로그인으로 갈 때 돌아갈 주소를 잃지 않는다", () => {
  render(<SignupForm next="/invite/abc" />);
  expect(screen.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login?next=%2Finvite%2Fabc");
});
