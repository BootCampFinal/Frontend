import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomMap } from "@/widgets/room-map";
import type { RoomState } from "@/entities/room";
import { accept, answer, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { OpenRoom } from "./open-room";

/** 지도 대신 핀 이름과 태그만 적는다. 지도는 room-map의 테스트에서 본다. */
vi.mock("@/widgets/room-map", () => ({
  RoomMap: ({ places, onEdit, onMovePin }: ComponentProps<typeof RoomMap>) => (
    <>
      <p>{`핀: ${places.map(({ name, tagId }) => `${name} ${tagId}`).join(", ")}`}</p>
      <button onClick={() => onEdit(places[0])}>핀에서 고치기</button>
      <p>{`자리: ${places[0]?.latitude}, ${places[0]?.longitude}`}</p>
      {[34, 35].map((latitude) => (
        <button key={latitude} onClick={() => onMovePin(places[0], { latitude, longitude: 127 })}>{`핀을 ${latitude}로 끌기`}</button>
      ))}
    </>
  ),
}));

const onReload = vi.fn();
beforeEach(() => {
  server.mockReset();
  onReload.mockReset();
  vi.stubGlobal("fetch", server);
});

const place = (id: number, name: string, folderId = 11) => ({
  id, name, tagId: 21, folderId, address: null, latitude: 33, longitude: 126, description: null, source: "PIN",
  publicPlaceId: null, createdByNickname: "영희",
});
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [
    { id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" },
    { id: 3, nickname: "민수", role: "VIEWER", status: "ACTIVE" },
  ],
  room: { id: 7, name: "부산", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [{ id: 11, name: "기본", isDefault: true }, { id: 12, name: "바다", isDefault: false }],
  tags: [{ id: 21, name: "명소", code: "SIGHT" }, { id: 23, name: "카페", code: "CAFE" }],
  places: [place(1, "태종대"), place(2, "감천마을")],
  planItems: [{ id: 41, placeId: 1, dayNumber: 1, position: 0, startTime: null, memo: null, createdByNickname: "영희" }],
} as unknown as RoomState;

const room = (changed: Partial<RoomState> = {}) => <OpenRoom state={{ ...state, ...changed }} justCreated={false} onReload={onReload} />;
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const inDialog = () => within(screen.getByRole("dialog"));
const folder = () => screen.getByRole("region", { name: "후보지" });
const cards = () => within(folder()).queryAllByRole("listitem").map((card) => card.textContent);
const toast = () => screen.getAllByRole("status").at(-1);

test("이름과 태그를 고치면 폴더, 일정, 지도에 똑같이 나온다", async () => {
  const view = render(room());
  answer({ "PATCH /api/rooms/7/places/1": { id: 1, version: 2, skippedFields: [] } });
  await press("핀에서 고치기");
  const name = inDialog().getByRole("textbox", { name: "이름" });
  await userEvent.clear(name);
  await userEvent.type(name, "태종대 등대");
  await userEvent.click(inDialog().getByRole("button", { name: "카페" }));
  await userEvent.click(inDialog().getByRole("button", { name: "다 했어요" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  view.rerender(room({ version: 2, places: [{ ...state.places[0], name: "태종대 등대", tagId: 23 }, state.places[1]] }));
  expect(cards()).toEqual(["태종대 등대카페1일차", "감천마을명소"]);
  expect(within(screen.getByRole("region", { name: "일정" })).getByText("태종대 등대")).toBeInTheDocument();
  expect(screen.getByText("핀: 태종대 등대 23, 감천마을 21")).toBeInTheDocument();
});

test("저장하지 못한 이름은 창에만 남고, 폴더와 일정, 지도에는 고치기 전 이름이 보인다", async () => {
  render(room());
  await press("핀에서 고치기");
  refuse(500, "INTERNAL_ERROR");
  await userEvent.type(inDialog().getByRole("textbox", { name: "이름" }), " 등대");
  expect(await inDialog().findByRole("alert")).toHaveTextContent("저장하지 못했어요");
  expect(inDialog().getByRole("textbox", { name: "이름" })).toHaveValue("태종대 등대");
  expect(screen.getByText("핀: 태종대 21, 감천마을 21")).toBeInTheDocument();
  expect(cards()[0]).toContain("태종대명소");
});

test("고치는 사이 다른 사람이 지우면 알린다", async () => {
  const view = render(room());
  await press("핀에서 고치기");
  view.rerender(room({ version: 2, places: [state.places[1]], planItems: [] }));
  expect(screen.getByRole("dialog")).toHaveAccessibleName("다른 사람이 이 장소를 먼저 지웠어요");
  await userEvent.click(inDialog().getAllByRole("button", { name: "닫기" })[0]);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

async function move(name: string) {
  await userEvent.click(within(folder()).getByRole("button", { name: `${name} 메뉴` }));
  await press("다른 폴더로 옮기기");
  await press("바다로 옮기기");
}
const showSea = () => press("바다");

test("폴더를 옮기면 기다리지 않고 바뀌고, 일차 배지는 그대로다", async () => {
  const view = render(room());
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await move("태종대");
  await showSea();
  expect(cards()).toEqual(["태종대명소1일차"]);
  expect(screen.getByRole("banner")).toHaveTextContent("저장하는 중");
  await act(async () => resolve(Response.json({ success: true, data: { id: 1, version: 3, skippedFields: [] }, error: null })));
  expect(calls()).toEqual(["PATCH /api/rooms/7/places/1"]);
  expect(sentBody()).toEqual({ folderId: 12 });
  expect(toast()).toHaveTextContent("태종대를 ‘바다’ 폴더로 옮겼어요");
  expect(onReload).toHaveBeenCalledOnce();
  view.rerender(room({ version: 2 })); // 옮기기 전 상태가 늦게 와도 돌아가지 않는다
  expect(cards()).toEqual(["태종대명소1일차"]);
  view.rerender(room({ version: 4 })); // 그 뒤에 다른 사람이 되돌려 놓았다
  expect(cards()).toEqual([]);
});

test("옮기지 못하면 제자리로 돌아오고, 다시 하기로 옮길 수 있다", async () => {
  render(room());
  await showSea();
  await press("전체");
  refuse(500, "INTERNAL_ERROR");
  await move("태종대");
  await waitFor(() => expect(toast()).toHaveTextContent("다른 폴더로 옮기지 못했어요"));
  await showSea();
  expect(cards()).toEqual([]);
  accept({ id: 1, version: 2, skippedFields: [] });
  await press("다시 하기");
  await waitFor(() => expect(toast()).toHaveTextContent("‘바다’ 폴더로 옮겼어요"));
  expect(cards()).toEqual(["태종대명소1일차"]);
});

test("그사이 지워진 것은 옮길 수 없으므로 다시 하기가 없다", async () => {
  render(room());
  refuse(404, "NOT_FOUND");
  await move("감천마을");
  await waitFor(() => expect(toast()).toHaveTextContent("다른 폴더로 옮기지 못했어요"));
  expect(screen.queryByRole("button", { name: "다시 하기" })).not.toBeInTheDocument();
});

test("골라 보던 폴더에서 카드가 빠져나가면 초점이 옆 카드로 간다", async () => {
  render(room({ places: [{ ...state.places[0], folderId: 12 }, { ...state.places[1], folderId: 12 }] }));
  await showSea();
  accept({ id: 1, version: 2, skippedFields: [] });
  await userEvent.click(within(folder()).getByRole("button", { name: "태종대 메뉴" }));
  await press("다른 폴더로 옮기기");
  await press("기본 폴더로 옮기기");
  expect(cards()).toEqual(["감천마을명소"]);
  expect(screen.getByRole("button", { name: "감천마을 메뉴" })).toHaveFocus();
  await waitFor(() => expect(toast()).toHaveTextContent("태종대를 기본 폴더로 옮겼어요"));
});

test("핀을 끌면 위도와 경도를 함께 보내고, 기다리지 않고 그 자리에 보인다", async () => {
  const view = render(room());
  accept({ id: 1, version: 2, skippedFields: [] });
  await press("핀을 34로 끌기");
  expect(screen.getByText("자리: 34, 127")).toBeInTheDocument();
  expect(calls()).toEqual(["PATCH /api/rooms/7/places/1"]);
  expect(sentBody()).toEqual({ latitude: 34, longitude: 127 });
  await waitFor(() => expect(toast()).toHaveTextContent("태종대 핀을 옮겼어요"));
  view.rerender(room({ version: 3 })); // 그 뒤에 다른 사람이 되돌려 놓았다
  expect(screen.getByText("자리: 33, 126")).toBeInTheDocument();
});

test("핀을 옮기지 못하면 전 자리로 돌아가고, 다시 하기로 옮길 수 있다", async () => {
  render(room());
  refuse(500, "INTERNAL_ERROR");
  await press("핀을 34로 끌기");
  await waitFor(() => expect(toast()).toHaveTextContent("핀을 옮기지 못했어요"));
  expect(screen.getByText("자리: 33, 126")).toBeInTheDocument();
  accept({ id: 1, version: 2, skippedFields: [] });
  await press("다시 하기");
  expect(screen.getByText("자리: 34, 127")).toBeInTheDocument();
});

test("앞의 저장이 실패해도 그사이 또 옮긴 자리를 지키고, 옛 자리로 다시 하기를 띄우지 않는다", async () => {
  render(room());
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await press("핀을 34로 끌기");
  await press("핀을 35로 끌기");
  accept({ id: 1, version: 2, skippedFields: [] });
  await act(async () => resolve(Response.json({ success: false, data: null, error: { code: "INTERNAL_ERROR", message: "" } }, { status: 500 })));
  await waitFor(() => expect(toast()).toHaveTextContent("태종대 핀을 옮겼어요"));
  expect(screen.getByText("자리: 35, 127")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "다시 하기" })).not.toBeInTheDocument();
});
