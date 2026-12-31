import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, sentBody, server, younghee } from "@/shared/lib/fake-server";
import { MyNickname } from "./my-nickname";

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const shown = (nickname: string) => screen.getByRole("button", { name: `닉네임 바꾸기, 지금은 ${nickname}` });
const input = () => screen.getByRole("textbox", { name: "닉네임" });
const save = () => userEvent.click(screen.getByRole("button", { name: "바꾸기" }));
const saves = () => calls().filter((call) => call === "PATCH /api/me");

/** 창을 열고 새 닉네임을 적는다. */
async function write(nickname: string) {
  accept(younghee);
  render(<MyNickname />);
  await userEvent.click(await screen.findByRole("button", { name: /영희/ }));
  expect(input()).toHaveValue("영희");
  expect(input()).toHaveFocus();
  await userEvent.clear(input());
  if (nickname) await userEvent.type(input(), nickname);
}

test.each(["", "영", " 영 ", "가나다라마바사아자차카"])("2자보다 짧거나 10자보다 길면 보내기 전에 알린다: 「%s」", async (nickname) => {
  await write(nickname);
  await save();
  expect(input()).toHaveAccessibleDescription("2자에서 10자까지 적어 주세요.");
  expect(input()).toHaveFocus();
  expect(saves()).toHaveLength(0);
  await userEvent.type(input(), "희");
  expect(input()).toHaveAccessibleDescription(/모든 회의실에서/);
});

test.each([
  ["수지", "수지", "닉네임을 ‘수지’로 바꿨어요"],
  [" 가나다라마바사아자참 ", "가나다라마바사아자참", "닉네임을 ‘가나다라마바사아자참’으로 바꿨어요"],
])("2자와 10자는 저장되고 바로 바뀐다: 「%s」", async (typed, nickname, notice) => {
  await write(typed);
  accept({ ...younghee, nickname });
  await save();
  await waitFor(() => expect(shown(nickname)).toBeInTheDocument());
  expect(sentBody()).toEqual({ nickname });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent(notice);
});

test("바꾸지 못하면 전 닉네임이 보이고, 적은 것은 남아 다시 누를 수 있다", async () => {
  await write("수지");
  refuse(500, "INTERNAL_ERROR");
  await save();
  expect(await screen.findByRole("alert")).toHaveTextContent("닉네임을 바꾸지 못했어요");
  expect(input()).toHaveValue("수지");
  expect(document.querySelector("button")).toHaveTextContent("영희");
  accept({ ...younghee, nickname: "수지" });
  await save();
  await waitFor(() => expect(shown("수지")).toBeInTheDocument());
  expect(saves()).toHaveLength(2);
});

test("서버가 닉네임을 거절하면 칸에 알린다", async () => {
  await write("수지");
  refuse(400, "INVALID_INPUT", [{ field: "nickname", reason: "서버 문구" }]);
  await save();
  await waitFor(() => expect(input()).toHaveAccessibleDescription("2자에서 10자까지 적어 주세요."));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("바꾸는 동안에는 닫히지 않고 두 번 보내지 않는다", async () => {
  await write("수지");
  let finish: (response: Response) => void = () => {};
  server.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  await userEvent.type(input(), "{Enter}{Enter}");
  expect(screen.getByRole("button", { name: "바꾸는 중…" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "닫기" })).toBeDisabled();
  expect(saves()).toHaveLength(1);
  await act(async () => finish(Response.json({ success: true, data: { ...younghee, nickname: "수지" }, error: null })));
  expect(shown("수지")).toBeInTheDocument();
});

test("그대로 두고 누르면 보내지 않고 닫는다", async () => {
  await write("영희");
  await save();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(saves()).toHaveLength(0);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
});

test("닉네임을 불러오지 못하면 아무것도 보이지 않는다", async () => {
  refuse(500, "INTERNAL_ERROR");
  const { container } = render(<MyNickname />);
  await waitFor(() => expect(server).toHaveBeenCalled());
  expect(container).toBeEmptyDOMElement();
});
