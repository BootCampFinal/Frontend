import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { answer, calls, server, younghee } from "@/shared/lib/fake-server";
import { InviteScreen } from "./invite-screen";

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const ME = "GET /api/me";
const PREVIEW = "GET /api/invites/Xk3v9Qp2";
const JOIN = "POST /api/invites/Xk3v9Qp2/join";
const loggedOut = { [ME]: "AUTH_REQUIRED" };
const loggedIn = { [ME]: younghee };
const room = { [PREVIEW]: { roomName: "부산 2박" } };
const login = "/login?next=%2Fi%2FXk3v9Qp2";

beforeEach(() => {
  router.replace.mockReset();
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

function open(answers: Record<string, unknown>) {
  answer(answers);
  render(<InviteScreen code="Xk3v9Qp2" />);
}

test("로그인하지 않았으면 회의실 이름과 로그인 버튼이 보이고, 로그인한 뒤 이 초대로 돌아온다", async () => {
  open({ ...loggedOut, ...room });
  expect(screen.getByRole("status")).toHaveTextContent("초대를 확인하는 중이에요.");
  expect(await screen.findByRole("heading", { name: "부산 2박" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "이메일로 시작하기" })).toHaveAttribute("href", login);
  expect(calls()).not.toContain(JOIN);
  expect(screen.getByRole("link", { name: "카카오로 시작하기" })).toHaveAttribute("href", "/oauth2/authorization/kakao");
  expect(screen.getByRole("link", { name: "구글로 시작하기" })).toHaveAttribute("href", "/oauth2/authorization/google");
});

test("t23 로그인했으면 묻지 않고 회의실로 들어간다", async () => {
  open({ ...loggedIn, ...room, [JOIN]: { roomId: 7 } });
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/7"));
});

test("들어가는 사이에 로그인이 풀렸으면 로그인 버튼이 보인다", async () => {
  open({ ...loggedIn, ...room, [JOIN]: "AUTH_REQUIRED" });
  expect(await screen.findByRole("link", { name: "이메일로 시작하기" })).toHaveAttribute("href", login);
});

test.each([
  ["t18 만료된 링크", { ...loggedIn, [PREVIEW]: "INVITE_EXPIRED" }, "만료된 링크입니다"],
  ["t60 들어가는 사이에 만료된 링크", { ...loggedIn, ...room, [JOIN]: "INVITE_EXPIRED" }, "만료된 링크입니다"],
  ["t21 8명이 찬 회의실", { ...loggedIn, ...room, [JOIN]: "ROOM_FULL" }, "인원이 다 찼습니다"],
  ["없는 링크", { ...loggedIn, [PREVIEW]: "NOT_FOUND" }, "없는 링크입니다"],
])("들어갈 수 없는 이유를 알리고 내 회의실로 보낸다: %s", async (_, answers, title) => {
  open(answers);
  expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "내 회의실로 가기" })).toHaveAttribute("href", "/rooms");
  expect(router.replace).not.toHaveBeenCalled();
});

test("t60 로그인하지 않고 만료된 링크를 열면 로그인한 뒤 다시 확인하게 한다", async () => {
  open({ ...loggedOut, [PREVIEW]: "INVITE_EXPIRED" });
  expect(await screen.findByRole("heading", { name: "만료된 링크입니다" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "로그인하기" })).toHaveAttribute("href", login);
});

test("확인하지 못하면 다시 불러올 수 있다", async () => {
  open({});
  expect(await screen.findByRole("heading", { name: "초대를 확인하지 못했어요" })).toBeInTheDocument();
  answer({ ...loggedIn, ...room, [JOIN]: { roomId: 7 } });
  await userEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledExactlyOnceWith("/rooms/7"));
});
