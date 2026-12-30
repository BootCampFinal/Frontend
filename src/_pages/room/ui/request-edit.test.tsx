import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, server } from "@/shared/lib/fake-server";
import { FakeSocket, socket } from "@/shared/lib/fake-socket";
import { RoomScreen } from "./room-screen";

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
  vi.stubGlobal("WebSocket", FakeSocket);
  Element.prototype.scrollIntoView = vi.fn(); // jsdom에는 없다
});

const people = (minsu: string) => [
  { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
  { id: 3, nickname: "민수", role: minsu, status: "ACTIVE" },
];
const state = (changed: Record<string, unknown> = {}) => ({
  changed: true, version: 1, onlineMemberIds: [1, 3], myMemberId: 3, members: people("VIEWER"), editRequests: [], myEditRequest: null,
  folders: [], tags: [], places: [], planItems: [],
  room: { id: 7, name: "부산 2박", description: null, country: "KR", linkRole: "VIEWER", startDate: null, endDate: null },
  ...changed,
});
async function open(changed?: Record<string, unknown>) {
  accept(state(changed));
  render(<RoomScreen roomId={7} />);
  await screen.findByRole("heading", { level: 1 });
  await waitFor(() => expect(socket()?.onmessage).toBeDefined());
}
// 넓은 화면의 위쪽과 좁은 화면의 아래쪽에 하나씩 있다. 테스트에는 CSS가 없어 둘 다 잡힌다
const buttons = (name: string) => screen.queryAllByRole("button", { name });
const ask = () => userEvent.click(buttons("편집 권한 요청")[0]);

test("뷰어가 요청하면 기다린다고 보이고, 허용되면 새로 고치지 않아도 고칠 수 있다", async () => {
  await open();
  expect(buttons("장소 검색")).toHaveLength(0);
  accept({ id: 5, version: 2 });
  await ask();
  expect(calls().at(-1)).toBe("POST /api/rooms/7/edit-requests");
  expect(await screen.findByText("편집 권한을 요청했어요. 영희 님이 답하면 알려 드릴게요")).toBeInTheDocument();
  expect(buttons("답을 기다리는 중")).toHaveLength(2);

  accept(state({ version: 3, members: people("EDITOR") }));
  act(() => socket().send(3, [1, 3]));
  expect(await screen.findByText("이제 함께 고칠 수 있어요")).toBeInTheDocument();
  expect(buttons("장소 검색")).toHaveLength(1);
  expect(buttons("답을 기다리는 중")).toHaveLength(0);

  // 다시 뷰어가 되면 수정 버튼이 사라지고 요청부터 할 수 있다
  accept(state({ version: 4 }));
  act(() => socket().send(4, [1, 3]));
  await waitFor(() => expect(buttons("편집 권한 요청")).toHaveLength(2));
  expect(buttons("장소 검색")).toHaveLength(0);
});

test("이미 요청했으면 방장의 답을 기다린다고 알리고, 거절된 뒤에는 다시 요청할 수 있다 (T-25)", async () => {
  await open();
  refuse(409, "CONFLICT");
  await ask();
  expect(await screen.findByText("방장의 답을 기다리고 있습니다")).toBeInTheDocument();
  accept({ id: 6, version: 3 });
  await userEvent.click(buttons("답을 기다리는 중")[0]);
  expect(await screen.findByText(/편집 권한을 요청했어요/)).toBeInTheDocument();
});

test("요청하지 못하면 알리고 다시 할 수 있다", async () => {
  await open();
  refuse(500, "INTERNAL_ERROR");
  await ask();
  expect(await screen.findByText("편집 권한을 요청하지 못했어요")).toBeInTheDocument();
  accept({ id: 5, version: 2 });
  await userEvent.click(buttons("다시 하기")[0]);
  expect(buttons("답을 기다리는 중")).toHaveLength(2);
});

test("방장에게는 요청 버튼이 없고, 온 요청의 수가 초대하기에 바로 보인다", async () => {
  await open({ myMemberId: 1 });
  expect(buttons("편집 권한 요청")).toHaveLength(0);
  accept(state({ version: 2, myMemberId: 1, editRequests: [{ id: 5, memberId: 3, createdAt: "2026-12-24T06:00:00Z" }] }));
  act(() => socket().send(2, [1, 3]));
  expect(await screen.findByRole("button", { name: /초대하기.*편집 권한 요청.*1.*개/ })).toBeInTheDocument();
});

const mine = (status: string, id = 5) => ({ myEditRequest: { id, status } });
/** 거절된 뒤 위쪽 버튼은 처음 글자로 돌아오고, 좁은 화면의 아래쪽 버튼은 다시 요청이라고 보인다. */
function seesRejected() {
  expect(buttons("편집 권한 요청")).toHaveLength(1);
  expect(buttons("편집 권한 다시 요청")).toHaveLength(1);
}

test("새로 고쳐도 기다리는 중이면 기다린다고 보인다", async () => {
  await open(mine("PENDING"));
  expect(buttons("답을 기다리는 중")).toHaveLength(2);
  expect(buttons("편집 권한 요청")).toHaveLength(0);
});

test("열어 둔 화면에서 거절되면 알리고, 다시 요청하면 기다린다고 보인다", async () => {
  await open(mine("PENDING"));
  accept(state({ version: 2, ...mine("REJECTED") }));
  act(() => socket().send(2, [1, 3]));
  expect(await screen.findByText("편집 권한 요청이 거절됐어요")).toBeInTheDocument();
  seesRejected();

  accept({ id: 6, version: 3 });
  await userEvent.click(buttons("다시 요청")[0]);
  expect(calls().at(-1)).toBe("POST /api/rooms/7/edit-requests");
  expect(buttons("답을 기다리는 중")).toHaveLength(2);

  accept(state({ version: 3, ...mine("PENDING", 6) }));
  act(() => socket().send(3, [1, 3]));
  await waitFor(() => expect(calls().at(-1)).toContain("since=2"));
  expect(buttons("답을 기다리는 중")).toHaveLength(2);
});

test("거절된 뒤 새로 열면 다시 요청할 수 있고 알림은 다시 띄우지 않는다", async () => {
  await open(mine("REJECTED"));
  seesRejected();
  expect(screen.queryByText("편집 권한 요청이 거절됐어요")).not.toBeInTheDocument();
});

test("거절된 적이 있는 사람을 편집자로 바꿨다가 뷰어로 돌리면 거절됐다고 알리지 않는다", async () => {
  await open(mine("REJECTED"));
  accept(state({ version: 2, members: people("EDITOR") }));
  act(() => socket().send(2, [1, 3]));
  expect(await screen.findByText("이제 함께 고칠 수 있어요")).toBeInTheDocument();
  accept(state({ version: 3, ...mine("REJECTED") }));
  act(() => socket().send(3, [1, 3]));
  await waitFor(seesRejected);
  expect(screen.queryByText("편집 권한 요청이 거절됐어요")).not.toBeInTheDocument();
});
