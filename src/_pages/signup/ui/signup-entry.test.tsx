import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { answer, server, younghee } from "@/shared/lib/fake-server";
import { SignupEntry } from "./signup-entry";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const KEY = "mijeong:return-to";
const INVITE = "/i/Xk3v9Qp2";

beforeEach(() => {
  sessionStorage.clear();
  sessionStorage.setItem(KEY, `${Date.now()} ${INVITE}`);
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

async function signUp() {
  render(<SignupEntry next={INVITE} />);
  await userEvent.type(screen.getByLabelText("이메일"), "younghee@example.com");
  await userEvent.type(screen.getByLabelText("비밀번호"), "travel2027");
  await userEvent.type(screen.getByLabelText("비밀번호 한 번 더"), "travel2027");
  await userEvent.type(screen.getByLabelText("닉네임"), "영희");
  await userEvent.click(screen.getByRole("button", { name: "가입하고 시작하기" }));
}

test("이메일로 가입하면 초대로 가고, 적어 둔 주소는 지운다", async () => {
  answer({ "GET /api/me": "AUTH_REQUIRED", "POST /api/auth/signup": younghee });
  await signUp();
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith(INVITE));
  expect(sessionStorage.getItem(KEY)).toBeNull();
});

test("가입하지 못하면 적어 둔 주소를 남겨 둔다", async () => {
  answer({ "GET /api/me": "AUTH_REQUIRED", "POST /api/auth/signup": "CONFLICT" });
  await signUp();
  expect(await screen.findByText("이미 가입한 이메일이에요.")).toBeInTheDocument();
  expect(router.replace).not.toHaveBeenCalled();
  expect(sessionStorage.getItem(KEY)).not.toBeNull();
});

test("이미 로그인한 사람이 가입 화면을 건너뛸 때도 지운다", async () => {
  answer({ "GET /api/me": younghee });
  render(<SignupEntry next={INVITE} />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith(INVITE));
  expect(sessionStorage.getItem(KEY)).toBeNull();
});
