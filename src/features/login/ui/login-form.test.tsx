import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, sentBody, server, younghee } from "@/shared/lib/fake-server";
import { LoginForm } from "./login-form";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const button = () => screen.getByRole("button");

async function logIn(next?: string) {
  render(<LoginForm next={next} />);
  await userEvent.type(screen.getByLabelText("이메일"), " younghee@example.com");
  await userEvent.type(screen.getByLabelText("비밀번호"), "travel2027{Enter}");
}

test("빈 채로 누르면 두 칸 모두 안내가 나오고 첫 칸으로 간다", async () => {
  render(<LoginForm />);
  await userEvent.click(button());
  expect(screen.getByLabelText("이메일")).toHaveAccessibleDescription("이메일을 적어 주세요.");
  expect(screen.getByLabelText("비밀번호")).toHaveAccessibleDescription("비밀번호를 적어 주세요.");
  expect(screen.getByLabelText("이메일")).toHaveFocus();
  expect(server).not.toHaveBeenCalled();
});

test("로그인하면 회의실 목록으로 간다", async () => {
  accept(younghee);
  await logIn();
  expect(calls()).toEqual(["POST /api/auth/login"]);
  expect(sentBody()).toEqual({ email: "younghee@example.com", password: "travel2027" });
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms");
});

test("보던 화면이 있으면 그 화면으로 돌아간다", async () => {
  accept(younghee);
  await logIn("/rooms/3?day=2");
  expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/3?day=2");
});

test("t06 로그인이 거절되면 무엇이 틀렸는지 밝히지 않고, 적은 내용은 남는다", async () => {
  refuse(401, "LOGIN_FAILED");
  await logIn();
  expect(screen.getByRole("alert")).toHaveTextContent("이메일이나 비밀번호가 맞지 않아요.");
  expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0);
  expect(screen.getByLabelText("비밀번호")).toHaveValue("travel2027");
  expect(router.replace).not.toHaveBeenCalled();
  await userEvent.type(screen.getByLabelText("비밀번호"), "!");
  expect(screen.getByRole("alert")).toBeEmptyDOMElement();
});

test("서버에 닿지 못하면 알리고, 다시 누르면 로그인된다", async () => {
  server.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await logIn();
  expect(screen.getByRole("alert")).toHaveTextContent("서버에 연결하지 못했어요.");
  accept(younghee);
  await userEvent.click(button());
  expect(router.replace).toHaveBeenCalledWith("/rooms");
});

test("보내는 동안에는 두 번 보내지 않는다", async () => {
  server.mockReturnValue(new Promise(() => {}));
  await logIn();
  expect(button()).toBeDisabled();
  expect(button()).toHaveTextContent("로그인하는 중…");
  await userEvent.type(screen.getByLabelText("비밀번호"), "{Enter}");
  expect(server).toHaveBeenCalledTimes(1);
});

test("회원가입으로 갈 때 돌아갈 주소를 잃지 않는다", () => {
  render(<LoginForm next="/invite/abc" />);
  expect(screen.getByRole("link", { name: "회원가입" })).toHaveAttribute("href", "/signup?next=%2Finvite%2Fabc");
});

test("소셜 로그인에 실패하고 돌아오면 알리고, 이메일로 해 보면 지운다", async () => {
  render(<LoginForm socialError="LOGIN_FAILED" />);
  const box = screen.getByText("로그인을 마치지 못했어요");
  expect(screen.getByText(/다시 눌러 주세요/)).toBeInTheDocument();
  await userEvent.click(button());
  expect(box).not.toBeInTheDocument();
});

test("같은 이메일로 다르게 가입했으면 처음 가입한 방법을 쓰라고 알린다", () => {
  render(<LoginForm socialError="CONFLICT" />);
  expect(screen.getByText("이 이메일은 다른 방법으로 가입했어요")).toBeInTheDocument();
  expect(screen.getByText("처음 가입한 방법으로 로그인해 주세요.")).toBeInTheDocument();
});
