import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { RoomState } from "@/entities/room";
import { accept, answer, calls, server } from "@/shared/lib/fake-server";
import type { RoomMap } from "@/widgets/room-map";
import { OpenRoom } from "./open-room";

/** 지도 대신 태그와 핀, 고른 조건만 적는다. */
vi.mock("@/widgets/room-map", () => ({
  RoomMap: ({ tags, places, filter, onFilter, onEdit }: ComponentProps<typeof RoomMap>) => (
    <>
      <p>{`지도: ${tags.map(({ name }) => name).join(" ")} / ${places.map(({ name, tagId }) => `${name} ${tagId}`).join(" ")} / ${filter.tagId ?? "전체"}`}</p>
      <button onClick={() => onFilter({ day: "all", tagId: 26 })}>야경만 보기</button>
      <button onClick={() => onEdit(places[0])}>핀에서 고치기</button>
    </>
  ),
}));

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const place = (id: number, name: string, tagId: number) => ({
  id, name, tagId, folderId: 11, address: null, latitude: 33, longitude: 126, description: null, source: "PIN",
  publicPlaceId: null, createdByNickname: "영희",
});
const first = [{ id: 21, name: "명소", code: "SIGHT" }, { id: 25, name: "기타", code: "ETC" }];
const state = {
  version: 1, onlineMemberIds: [], myMemberId: 1, editRequests: [],
  members: [{ id: 1, nickname: "영희", role: "OWNER", status: "ACTIVE" }],
  room: { id: 7, name: "부산", description: null, country: "KR", linkRole: "VIEWER", startDate: "2027-02-06", endDate: "2027-02-08" },
  folders: [{ id: 11, name: "기본", isDefault: true }],
  tags: [...first, { id: 26, name: "야경", code: "CUSTOM" }],
  places: [place(1, "태종대", 26), place(2, "감천마을", 21)],
  planItems: [],
} as unknown as RoomState;
const room = (changed: Partial<RoomState> = {}) => <OpenRoom state={{ ...state, ...changed }} justCreated={false} onReload={vi.fn()} />;
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const inDialog = () => within(screen.getByRole("dialog"));

test("만든 태그는 다시 받기 전에도 바로 골라지고, 받은 뒤에 두 번 나오지 않는다", async () => {
  const view = render(room());
  await press("핀에서 고치기");
  await press("새 태그");
  answer({
    "POST /api/rooms/7/tags": { id: 28, version: 2 },
    "PATCH /api/rooms/7/places/1": { id: 1, version: 3, skippedFields: [] },
  });
  await userEvent.type(inDialog().getByRole("textbox", { name: "새 태그 이름" }), "사진 명당{Enter}");
  expect(await inDialog().findByRole("button", { name: "사진 명당", pressed: true })).toBeInTheDocument();
  await waitFor(() => expect(calls()).toEqual(["POST /api/rooms/7/tags", "PATCH /api/rooms/7/places/1"]));
  view.rerender(room({ version: 3, tags: [...state.tags, { id: 28, name: "사진 명당", code: "CUSTOM" }], places: [{ ...state.places[0], tagId: 28 }, state.places[1]] }));
  expect(inDialog().getAllByRole("button", { name: "사진 명당" })).toHaveLength(1);
  expect(screen.getByText("지도: 명소 기타 야경 사진 명당 / 태종대 28 감천마을 21 / 전체")).toBeInTheDocument();
});

test("t32 태그를 지우면 달려 있던 곳이 기타로 바뀌고, 그 태그로 골라 보고 있었으면 전체로 돌아온다", async () => {
  render(room());
  await press("야경만 보기");
  expect(screen.getByText(/ 태종대 26 감천마을 21 \/ 26$/)).toBeInTheDocument();
  await press("핀에서 고치기");
  await press("새 태그");
  await press("야경 태그 지우기");
  accept({ version: 2 });
  await press("태그 지우기");
  expect(await screen.findByText("지도: 명소 기타 / 태종대 25 감천마을 21 / 전체")).toBeInTheDocument();
  await userEvent.click(inDialog().getByRole("button", { name: "닫기" }));
  expect(inDialog().getByRole("button", { name: "기타", pressed: true })).toBeInTheDocument();
});
