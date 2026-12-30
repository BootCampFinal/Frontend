import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Folder, Place, Tag } from "@/entities/place";
import type { PlanItem } from "@/entities/plan-item";
import type { Area, FoundPlace } from "@/features/search-place";
import { accept, answer, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { PlaceList } from "./place-list";
import { PlaceSearch, type PlaceSearchHandle } from "./place-search";

const onChanged = vi.fn();
const onToast = vi.fn();
const onFound = vi.fn();
const look = vi.fn<() => Area | undefined>();
const onPin = vi.fn();
const onDelete = vi.fn();
const onEdit = vi.fn();
const onMove = vi.fn();
const onDeleteFolder = vi.fn();

beforeEach(() => {
  server.mockReset();
  onChanged.mockReset();
  onToast.mockReset();
  onFound.mockReset();
  look.mockReset();
  onPin.mockReset();
  onEdit.mockReset();
  onMove.mockReset();
  onDelete.mockReset();
  localStorage.clear();
  vi.stubGlobal("fetch", server);
});

afterEach(() => vi.unstubAllGlobals());

const basic: Folder = { id: 11, name: "기본", isDefault: true };
const sea: Folder = { id: 12, name: "바다", isDefault: false };
const tags: Tag[] = [
  { id: 21, name: "명소", code: "SIGHT" },
  { id: 26, name: "야경", code: "CUSTOM" },
];
const found = (publicPlaceId: number, name = `제주 ${publicPlaceId}`, alreadyAdded = false): FoundPlace => ({
  publicPlaceId, name, address: "제주시 애월읍", latitude: 33.4, longitude: 126.3, alreadyAdded,
});
const place = (id: number, name: string, folderId: number, tagId = 21): Place => ({
  id, name, folderId, tagId, address: "제주시 애월읍", latitude: 33.4, longitude: 126.3, description: null,
  source: "TOUR_API", publicPlaceId: id, createdByNickname: "영희",
});

function openSearch({ folders = [basic, sea], places = [] as Place[] } = {}) {
  return render(<PlaceSearch roomId={7} folders={folders} places={places} onBack={vi.fn()} onPin={onPin} look={look} onFound={onFound} onChanged={onChanged} />);
}
const type = (text: string) => userEvent.type(screen.getByRole("textbox", { name: "장소 이름" }), text);
const url = (q: string, page = 1) => `GET /api/rooms/7/place-search?${new URLSearchParams({ q, page: `${page}` })}`;

test("다 적으면 한 번만 찾고, 이미 담은 곳에는 「담은 곳」이 보인다", async () => {
  openSearch();
  accept({ items: [found(1, "협재해수욕장"), found(2, "협재포구", true)], hasNext: false });
  await type(" 협재");
  expect(await screen.findByRole("button", { name: "협재해수욕장 담기" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "협재포구 담은 곳" })).toHaveAttribute("aria-disabled", "true");
  expect(calls()).toEqual([url("협재")]);
  expect(screen.queryByRole("button", { name: "더 보기" })).not.toBeInTheDocument();
});

test("t28 담기를 한 번 누르면 기본 폴더에 담고, 두 번 눌러도 한 번만 보낸다", async () => {
  openSearch();
  accept({ items: [found(1, "협재해수욕장")], hasNext: false });
  await type("협재");
  const button = await screen.findByRole("button", { name: "협재해수욕장 담기" });
  accept({ id: 31, version: 2 });
  await userEvent.dblClick(button);
  expect(await screen.findByRole("button", { name: "협재해수욕장 담은 곳" })).toHaveFocus();
  expect(calls().slice(1)).toEqual(["POST /api/rooms/7/places"]);
  expect(sentBody()).toEqual({ type: "PUBLIC", publicPlaceId: 1, folderId: 11 });
  expect(onChanged).toHaveBeenCalledOnce();
});

test("t29 그사이 다른 일행이 담았으면 「담은 곳」으로 바뀐다", async () => {
  openSearch();
  accept({ items: [found(1, "협재해수욕장")], hasNext: false });
  await type("협재");
  refuse(409, "CONFLICT");
  await userEvent.click(await screen.findByRole("button", { name: "협재해수욕장 담기" }));
  expect(await screen.findByRole("button", { name: "협재해수욕장 담은 곳" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(onChanged).toHaveBeenCalledOnce();
});

test.each([
  ["찾기 전에 담은 곳", true],
  ["찾은 뒤에 담은 곳", false],
])("후보지에서 지우면 「담은 곳」이 없어지고 다시 담을 수 있다: %s", async (_, before) => {
  const props = { roomId: 7, folders: [basic, sea], onBack: vi.fn(), onPin, look, onFound, onChanged };
  const inRoom = [place(1, "협재해수욕장", 11)];
  const view = render(<PlaceSearch {...props} places={before ? inRoom : []} />);
  accept({ items: [found(1, "협재해수욕장", before)], hasNext: false });
  await type("협재");
  if (!before) {
    accept({ id: 31, version: 2 });
    await userEvent.click(await screen.findByRole("button", { name: "협재해수욕장 담기" }));
    view.rerender(<PlaceSearch {...props} places={inRoom} />);
  }
  expect(await screen.findByRole("button", { name: "협재해수욕장 담은 곳" })).toBeInTheDocument();
  view.rerender(<PlaceSearch {...props} places={[]} />);
  accept({ id: 32, version: 4 });
  await userEvent.click(screen.getByRole("button", { name: "협재해수욕장 담기" }));
  expect(await screen.findByRole("button", { name: "협재해수욕장 담은 곳" })).toBeInTheDocument();
  expect(sentBody()).toEqual({ type: "PUBLIC", publicPlaceId: 1, folderId: 11 });
});

test("담지 못하면 알리고, 다시 담을 수 있다", async () => {
  openSearch();
  accept({ items: [found(1, "협재해수욕장")], hasNext: false });
  await type("협재");
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(await screen.findByRole("button", { name: "협재해수욕장 담기" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("담지 못했어요");
  accept({ id: 31, version: 2 });
  await userEvent.click(screen.getByRole("button", { name: "협재해수욕장 담기" }));
  expect(await screen.findByRole("button", { name: "협재해수욕장 담은 곳" })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("고른 폴더를 회의실마다 기억하고, 그 폴더가 지워졌으면 기본 폴더에 담는다", async () => {
  const first = openSearch();
  answer({ [url("협재")]: { items: [found(1)], hasNext: false } });
  await type("협재");
  await userEvent.selectOptions(await screen.findByRole("combobox", { name: "담을 폴더" }), "바다");
  first.unmount();

  const second = openSearch();
  await type("협재");
  expect(await screen.findByRole("combobox")).toHaveDisplayValue("바다");
  second.rerender(<PlaceSearch roomId={7} folders={[basic]} places={[]} onBack={vi.fn()} onPin={onPin} look={look} onFound={onFound} onChanged={onChanged} />);
  expect(screen.getByRole("combobox")).toHaveDisplayValue("기본");
});

test("15개가 넘으면 더 보고, 더 보기가 실패해도 앞의 결과는 남는다", async () => {
  openSearch();
  accept({ items: Array.from({ length: 15 }, (_, i) => found(i + 1)), hasNext: true });
  await type("제주");
  const more = await screen.findByRole("button", { name: "더 보기" });
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(more);
  expect(await screen.findByRole("alert")).toHaveTextContent("더 불러오지 못했어요");
  expect(screen.getAllByRole("listitem")).toHaveLength(15);
  accept({ items: [found(16)], hasNext: false });
  await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
  await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(16));
  expect(calls()).toEqual([url("제주"), url("제주", 2), url("제주", 2)]);
  expect(screen.queryByRole("button", { name: "더 보기" })).not.toBeInTheDocument();
});

test("검색에 실패하면 다시 찾을 수 있고, 결과가 없으면 알린다", async () => {
  openSearch();
  refuse(500, "INTERNAL_ERROR");
  await type("없는곳");
  const retry = await screen.findByRole("button", { name: "다시 찾기" });
  expect(screen.getByText("검색이 안 돼요")).toBeInTheDocument();
  accept({ items: [], hasNext: false });
  await userEvent.click(screen.getByRole("button", { name: "지도에 핀 찍기" }));
  await userEvent.click(retry);
  expect(await screen.findAllByText("검색 결과가 없습니다")).toHaveLength(2); // 하나는 화면 읽기 프로그램용
  await userEvent.click(screen.getByRole("button", { name: "지도에 핀 찍기" }));
  expect(onPin).toHaveBeenCalledTimes(2);
});

test("늦게 온 앞의 결과가 새 결과를 덮지 않는다", async () => {
  openSearch();
  let late: (response: Response) => void = () => {};
  server.mockImplementationOnce(() => new Promise((resolve) => (late = resolve)));
  await type("협재");
  await waitFor(() => expect(calls()).toHaveLength(1));
  accept({ items: [found(2, "협재포구")], hasNext: false });
  await type("포구");
  expect(await screen.findByText("협재포구")).toBeInTheDocument();
  await act(async () => late(Response.json({ success: true, data: { items: [found(1, "옛 결과")], hasNext: false }, error: null })));
  expect(screen.queryByText("옛 결과")).not.toBeInTheDocument();
});

test("t76 띄어쓰기와 기호만 적으면 찾지 않고, 지우면 결과도 사라진다", async () => {
  openSearch();
  await type(" !?");
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(server).not.toHaveBeenCalled();
  accept({ items: [found(1, "협재해수욕장")], hasNext: false });
  await type("협재");
  await screen.findByText("협재해수욕장");
  await userEvent.click(screen.getByRole("button", { name: "지우기" }));
  expect(screen.queryByText("협재해수욕장")).not.toBeInTheDocument();
  expect(screen.getByRole("textbox")).toHaveFocus();
});

const places = [place(1, "협재해수욕장", 12), place(2, "새별오름", 11, 26)];

function openList(changed: Partial<Parameters<typeof PlaceList>[0]> = {}) {
  const props = { roomId: 7, folders: [basic, sea], tags, places, allPlaces: places, dates: [], planItems: [], editable: true, backFromSearch: false, onSearch: vi.fn(), pinning: false, onPin, pinButton: null, onEdit, onMove, onDelete, onDeleteFolder, onToast, onChanged };
  const view = render(<PlaceList {...props} {...changed} />);
  return { ...view, update: (next: typeof changed) => view.rerender(<PlaceList {...props} {...changed} {...next} />) };
}
const cards = () => screen.queryAllByRole("listitem").map((card) => card.textContent);

test("카드에 이름과 태그가 보이고, 폴더를 고르면 그 폴더에 담은 곳만 보인다", async () => {
  openList();
  expect(cards()).toEqual(["협재해수욕장제주시 애월읍명소", "새별오름제주시 애월읍야경"]);
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  expect(cards()).toEqual(["협재해수욕장제주시 애월읍명소"]);
  await userEvent.click(screen.getByRole("button", { name: "전체" }));
  expect(cards()).toHaveLength(2);
});

test("직접 버튼으로 핀을 찍으러 가고, 보기만 하는 사람에게는 없다", async () => {
  openList();
  await userEvent.click(screen.getByRole("button", { name: "직접 핀 찍기" }));
  expect(onPin).toHaveBeenCalledOnce();
  cleanup();
  openList({ editable: false });
  expect(screen.queryByRole("button", { name: "직접 핀 찍기" })).not.toBeInTheDocument();
});

test("폴더를 만들면 그 폴더가 골라진다", async () => {
  const { rerender } = openList({ folders: [basic] });
  await userEvent.click(screen.getByRole("button", { name: "새 폴더 만들기" }));
  const dialog = screen.getByRole("dialog", { name: "새 폴더 만들기" });
  await userEvent.click(within(dialog).getByRole("button", { name: "만들기" }));
  expect(within(dialog).getByText("폴더 이름을 적어 주세요.")).toBeInTheDocument();
  expect(server).not.toHaveBeenCalled();

  accept({ id: 12, version: 2 });
  await userEvent.type(within(dialog).getByRole("textbox", { name: "폴더 이름" }), " 바다 {Enter}");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(calls()).toEqual(["POST /api/rooms/7/folders"]);
  expect(sentBody()).toEqual({ name: "바다" });
  expect(onChanged).toHaveBeenCalledOnce();
  rerender(
    <PlaceList roomId={7} folders={[basic, sea]} tags={tags} places={places} allPlaces={places} dates={[]} planItems={[]} editable backFromSearch={false} onSearch={vi.fn()} pinning={false} onPin={onPin} pinButton={null} onEdit={onEdit} onMove={onMove} onDelete={onDelete} onDeleteFolder={onDeleteFolder} onToast={onToast} onChanged={onChanged} />,
  );
  expect(screen.getByRole("button", { name: "바다", pressed: true })).toBeInTheDocument();
});

test("폴더를 저장하는 중에는 창이 닫히지 않는다", async () => {
  openList();
  await userEvent.click(screen.getByRole("button", { name: "새 폴더 만들기" }));
  const dialog = screen.getByRole("dialog", { name: "새 폴더 만들기" });
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await userEvent.type(within(dialog).getByRole("textbox", { name: "폴더 이름" }), "산{Enter}");
  await userEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
  fireEvent.pointerDown(dialog);
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  await act(async () => resolve(Response.json({ success: true, data: { id: 13, version: 2 }, error: null })));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(calls()).toEqual(["POST /api/rooms/7/folders"]);
});

test("고른 폴더를 한 번 더 누르면 이름을 바꿀 수 있고, 실패하면 적은 이름이 남는다", async () => {
  openList();
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  const dialog = screen.getByRole("dialog", { name: "폴더 이름 바꾸기" });
  const input = within(dialog).getByRole("textbox", { name: "폴더 이름" });
  expect(input).toHaveValue("바다");
  await userEvent.clear(input);
  await userEvent.type(input, "🌊".repeat(31));
  await userEvent.click(within(dialog).getByRole("button", { name: "바꾸기" }));
  expect(within(dialog).getByText("30자까지 적을 수 있어요.")).toBeInTheDocument();
  await userEvent.clear(input);
  await userEvent.type(input, "서쪽 바다");
  refuse(500, "INTERNAL_ERROR");
  await userEvent.click(within(dialog).getByRole("button", { name: "바꾸기" }));
  expect(await within(dialog).findByRole("alert")).toHaveTextContent("이름을 바꾸지 못했어요");
  expect(input).toHaveValue("서쪽 바다");
  accept({ id: 12, version: 3, skippedFields: [] });
  await userEvent.click(within(dialog).getByRole("button", { name: "바꾸기" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(calls().at(-1)).toBe("PATCH /api/rooms/7/folders/12");
  expect(sentBody()).toEqual({ name: "서쪽 바다" });
});

const planItem = (id: number, placeId: number, dayNumber: number | null): PlanItem => ({
  id, placeId, dayNumber, position: 0, startTime: null, memo: null, createdByNickname: "영희",
});
const dates = ["2027-02-06", "2027-02-07", "2027-02-08"];

async function openAdding(changed: Parameters<typeof openList>[0] = {}) {
  openList({ dates, ...changed });
  await userEvent.click(screen.getByRole("button", { name: "협재해수욕장 메뉴" }));
  await userEvent.click(screen.getByRole("button", { name: "날짜에 담기" }));
  return screen.getByRole("dialog", { name: "어느 날에 담을까요?" });
}
const rows = (dialog: HTMLElement) => within(dialog).getAllByRole("radio").map((radio) => radio.closest("label")?.textContent);

test("담은 날이 배지로 보이고, 같은 날에 두 번 담아도 한 번만 적힌다 (T-37)", () => {
  openList({ dates, planItems: [planItem(41, 1, 3), planItem(42, 1, null), planItem(43, 1, 1), planItem(44, 1, 1)] });
  expect(cards()).toEqual(["협재해수욕장제주시 애월읍명소1일차, 3일차, 날짜 미정", "새별오름제주시 애월읍야경"]);
});

test("날을 골라 그날의 맨 끝에 담고 알린다", async () => {
  const dialog = await openAdding({ planItems: [planItem(41, 2, 1)] });
  expect(dialog).toHaveTextContent("협재해수욕장 · 여러 날에 담아도 돼요");
  expect(rows(dialog)).toEqual(["1일차2월 6일 토1곳", "2일차2월 7일 일0곳", "3일차2월 8일 월0곳", "날짜 미정나중에 정하기0곳"]);
  expect(within(dialog).getByRole("button", { name: "1일차에 담기" })).toBeInTheDocument();
  await userEvent.click(within(dialog).getByRole("radio", { name: /날짜 미정/ }));
  accept({ id: 45, version: 2 });
  await userEvent.click(within(dialog).getByRole("button", { name: "날짜 미정에 담기" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(calls()).toEqual(["POST /api/rooms/7/plan-items"]);
  expect(sentBody()).toEqual({ placeId: 1, dayNumber: null, beforeItemId: null });
  expect(onToast).toHaveBeenLastCalledWith({ text: "협재해수욕장 · 날짜 미정에 담았어요" });
  expect(onChanged).toHaveBeenCalledOnce();
});

test("담지 못하면 창이 남고 고른 날도 그대로다. 버튼 글자는 바뀌지 않는다", async () => {
  const dialog = await openAdding();
  await userEvent.click(within(dialog).getByRole("radio", { name: /3일차/ }));
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  const button = within(dialog).getByRole("button", { name: "3일차에 담기" });
  await userEvent.click(button);
  expect(button).toBeDisabled();
  await userEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
  fireEvent.pointerDown(dialog);
  await act(async () => resolve(Response.json({ success: false, data: null, error: { code: "INTERNAL_ERROR" } }, { status: 500 })));
  expect(within(dialog).getByRole("alert")).toHaveTextContent("날짜에 담지 못했어요고른 날은 그대로 있어요. 다시 눌러 주세요.");
  expect(within(dialog).getByRole("radio", { name: /3일차/ })).toBeChecked();
  expect(onToast).not.toHaveBeenCalled();
  accept({ id: 45, version: 2 });
  await userEvent.click(within(dialog).getByRole("button", { name: "3일차에 담기" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("날짜를 정하지 않은 회의실에서는 날짜 미정에만 담을 수 있다", async () => {
  const dialog = await openAdding({ dates: [] });
  expect(dialog).not.toHaveTextContent("여러 날에 담아도 돼요");
  expect(rows(dialog)).toEqual(["날짜 미정나중에 정하기0곳"]);
  expect(within(dialog).getByRole("button", { name: "날짜 미정에 담기" })).toBeInTheDocument();
});

test("보기만 하는 사람은 폴더를 골라 볼 수만 있다", async () => {
  openList({ editable: false });
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["전체", "바다", "협재해수욕장"]);
});

test("보이는 결과를 지도에 넘기고, 화면을 닫으면 비운다", async () => {
  const { unmount } = openSearch();
  accept({ items: [found(1), found(2)], hasNext: false });
  await type("제주");
  await waitFor(() => expect(onFound).toHaveBeenLastCalledWith({ places: [found(1), found(2)], followsMap: false }));
  unmount();
  expect(onFound).toHaveBeenLastCalledWith({ places: [], followsMap: false });
});

test("결과가 없으면 지도에 아무것도 넘기지 않는다", async () => {
  const { unmount } = openSearch();
  accept({ items: [], hasNext: false });
  await type("없는곳");
  await screen.findAllByText("검색 결과가 없습니다");
  unmount();
  expect(onFound).not.toHaveBeenCalled();
});

const open = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const inDialog = () => within(screen.getByRole("dialog"));

test("카드를 누르면 주소와 설명, 담은 날과 폴더, 담은 사람이 보인다", async () => {
  const seen = { ...places[0], description: "해 질 때쯤 가면 좋대요" };
  openList({ places: [seen, places[1]], allPlaces: [seen, places[1]], dates, planItems: [planItem(41, 1, 2)] });
  await open("협재해수욕장");
  const dialog = screen.getByRole("dialog", { name: "협재해수욕장" });
  for (const text of ["제주시 애월읍", "명소", "2일차", "바다 폴더", "해 질 때쯤 가면 좋대요", "영희 님이 담았어요"]) {
    expect(within(dialog).getByText(text)).toBeInTheDocument();
  }
  await userEvent.click(inDialog().getByRole("button", { name: "닫기" }));
  await open("새별오름");
  expect(inDialog().getByText("아직 적은 설명이 없어요")).toBeInTheDocument();
  expect(inDialog().getByText("기본 폴더")).toBeInTheDocument();
});

test("보기만 하는 사람은 자세히 볼 수만 있고 고칠 수 없다", async () => {
  openList({ editable: false });
  await open("협재해수욕장");
  expect(inDialog().getAllByRole("button").map((button) => button.textContent || button.ariaLabel)).toEqual(["닫기"]);
});

test("자세히 보다가 날짜에 담거나 고치거나 지울 수 있다", async () => {
  openList({ dates });
  await open("협재해수욕장");
  await userEvent.click(inDialog().getByRole("button", { name: "고치기" }));
  expect(onEdit).toHaveBeenCalledExactlyOnceWith(places[0]);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  await open("협재해수욕장");
  await userEvent.click(inDialog().getByRole("button", { name: "지우기" }));
  expect(onDelete).toHaveBeenCalledExactlyOnceWith(places[0]);
  await open("협재해수욕장");
  await userEvent.click(inDialog().getByRole("button", { name: "날짜에 담기" }));
  expect(screen.getByRole("dialog", { name: "어느 날에 담을까요?" })).toBeInTheDocument();
});

test("메뉴의 「고치기」로도 고치는 창을 연다", async () => {
  openList();
  await open("협재해수욕장 메뉴");
  await userEvent.click(inDialog().getByRole("button", { name: "고치기" }));
  expect(onEdit).toHaveBeenCalledExactlyOnceWith(places[0]);
});

const food: Folder = { id: 13, name: "먹을 곳", isDefault: false };
async function openMoving(changed: Parameters<typeof openList>[0] = {}) {
  const view = openList({ folders: [basic, sea, food], ...changed });
  await open("새별오름 메뉴");
  await userEvent.click(inDialog().getByRole("button", { name: "다른 폴더로 옮기기" }));
  return view;
}

test("메뉴에서 폴더를 골라 옮긴다. 지금 있는 폴더를 고르면 닫기만 한다", async () => {
  await openMoving();
  const dialog = screen.getByRole("dialog", { name: "어느 폴더로 옮길까요?" });
  expect(rows(dialog)).toEqual(["기본 폴더1곳 · 지금 여기 있어요", "바다1곳", "먹을 곳0곳"]);
  expect(inDialog().getByRole("button", { name: "바다로 옮기기" })).toBeInTheDocument();
  await userEvent.click(inDialog().getByRole("radio", { name: /기본 폴더/ }));
  await userEvent.click(inDialog().getByRole("button", { name: "기본 폴더에 두기" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(onMove).not.toHaveBeenCalled();
  await open("새별오름 메뉴");
  await userEvent.click(inDialog().getByRole("button", { name: "다른 폴더로 옮기기" }));
  await userEvent.click(inDialog().getByRole("radio", { name: /먹을 곳/ }));
  await userEvent.click(inDialog().getByRole("button", { name: "먹을 곳으로 옮기기" }));
  expect(onMove).toHaveBeenCalledExactlyOnceWith(places[1], food);
});

test("옮기다가 새 폴더를 만들면 그 폴더가 골라진 채 돌아온다", async () => {
  const view = await openMoving({ folders: [basic, sea] });
  await userEvent.click(inDialog().getByRole("button", { name: "새 폴더 만들기" }));
  accept({ id: 13, version: 2 });
  await userEvent.type(inDialog().getByRole("textbox", { name: "폴더 이름" }), "먹을 곳{Enter}");
  expect(await screen.findByRole("dialog", { name: "어느 폴더로 옮길까요?" })).toBeInTheDocument();
  expect(inDialog().getByRole("button", { name: "옮기기" })).toBeDisabled(); // 새 폴더가 들어오기 전에 다른 폴더로 옮기지 않는다
  view.update({ folders: [basic, sea, food] });
  await userEvent.click(inDialog().getByRole("button", { name: "먹을 곳으로 옮기기" }));
  expect(onMove).toHaveBeenCalledExactlyOnceWith(places[1], food);
  expect(screen.getByRole("button", { name: "전체", pressed: true })).toBeInTheDocument();
});

test.each(["자세히", "다른 폴더로 옮기기", "날짜에 담기"])("%s 창을 연 사이 지워졌다가 되돌려져도 창이 저절로 다시 뜨지 않는다", async (what) => {
  const view = openList({ dates });
  await open(what === "자세히" ? "새별오름" : "새별오름 메뉴");
  if (what !== "자세히") await userEvent.click(inDialog().getByRole("button", { name: what }));
  expect(screen.getByRole("dialog")).toBeInTheDocument();
  view.update({ places: [places[0]], allPlaces: [places[0]] });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  view.update({});
  expect(screen.getByRole("button", { name: "새별오름" })).toBeInTheDocument();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

const seongsan: Area = { south: 33.4, west: 126.8, north: 33.5, east: 126.95 };
const asked = () => server.mock.calls.map(([path]) => Object.fromEntries(new URL(String(path), "http://x").searchParams));
const cafes = (hasNext = false) => accept({ items: [found(1, "파도 커피"), found(2, "언덕 카페")], hasNext });
const range = { south: "33.4", west: "126.8", north: "33.5", east: "126.95" };

/** 현재 위치를 물으면 이렇게 답한다. 자리를 주지 않으면 거절한 것이다. */
function locateAt(latitude?: number, longitude?: number) {
  const getCurrentPosition = vi.fn((ok: PositionCallback, no: PositionErrorCallback) =>
    latitude === undefined ? no({} as GeolocationPositionError) : ok({ coords: { latitude, longitude } } as GeolocationPosition),
  );
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator), { geolocation: { getCurrentPosition } }));
  return getCurrentPosition;
}

test("t86 보고 있는 지도의 범위를 함께 보내고, 「근처」가 없으면 현재 위치를 묻지 않는다", async () => {
  const ask = locateAt(33.5, 126.5);
  look.mockReturnValue(seongsan);
  openSearch();
  cafes();
  await type("커피숍");
  await screen.findByRole("button", { name: "파도 커피 담기" });
  expect(asked()).toEqual([{ q: "커피숍", page: "1", ...range }]);
  expect(ask).not.toHaveBeenCalled();
  expect(onFound.mock.lastCall![0].followsMap).toBe(true);
});

test("t87 「근처」를 적으면 현재 위치를 보내고, 더 볼 때도 같은 곳을 기준으로 찾는다", async () => {
  const ask = locateAt(33.5, 126.5);
  look.mockReturnValue(seongsan);
  openSearch();
  cafes(true);
  await type("근처 커피숍");
  const more = await screen.findByRole("button", { name: "더 보기" });
  look.mockReturnValue({ south: 33.2, west: 126.2, north: 33.3, east: 126.3 }); // 그사이 지도가 옮겨졌다
  ask.mockClear();
  accept({ items: [found(3, "등대 카페")], hasNext: false });
  await userEvent.click(more);
  await screen.findByRole("button", { name: "등대 카페 담기" });
  const here = { q: "근처 커피숍", ...range, latitude: "33.5", longitude: "126.5" };
  expect(asked()).toEqual([{ ...here, page: "1" }, { ...here, page: "2" }]);
  expect(ask).not.toHaveBeenCalled();
});

test.each([
  ["거절했을 때", undefined, undefined],
  ["제주 밖일 때", 37.5665, 126.978],
])("t87 현재 위치를 쓸 수 없으면 보고 있는 지도로 찾는다: %s", async (_, latitude, longitude) => {
  locateAt(latitude, longitude);
  look.mockReturnValue(seongsan);
  openSearch();
  cafes();
  await type("근처 커피숍");
  await screen.findByRole("button", { name: "파도 커피 담기" });
  expect(asked()).toEqual([{ q: "근처 커피숍", page: "1", ...range }]);
});

test("t87 「근처」만 적으면 찾지 않고 무엇을 찾을지 적어 달라고 한다", async () => {
  const ask = locateAt(33.5, 126.5);
  openSearch();
  await type("근처 ");
  expect(screen.getByText("무엇을 찾을지 적어 주세요", { selector: "p" })).toBeInTheDocument();
  await act(() => new Promise((done) => setTimeout(done, 350)));
  expect(server).not.toHaveBeenCalled();
  expect(ask).not.toHaveBeenCalled();
});

test("t88 지역이나 가게 이름을 적으면 지도를 옮겨도 다시 찾을 것이 없다", async () => {
  look.mockReturnValue(seongsan);
  openSearch();
  cafes();
  await type("애월 커피숍");
  await screen.findByRole("button", { name: "파도 커피 담기" });
  expect(onFound.mock.lastCall![0].followsMap).toBe(false);
});

test("옮긴 지도에서 다시 찾으면 「근처」를 적었어도 그 지도를 기준으로 찾는다", async () => {
  locateAt(33.5, 126.5);
  look.mockReturnValue(seongsan);
  const search = createRef<PlaceSearchHandle>();
  render(<PlaceSearch ref={search} roomId={7} folders={[basic]} places={[]} onBack={vi.fn()} onPin={onPin} look={look} onFound={onFound} onChanged={onChanged} />);
  cafes();
  await type("근처 커피숍");
  await screen.findByRole("button", { name: "파도 커피 담기" });
  accept({ items: [found(3, "등대 카페")], hasNext: false });
  act(() => search.current!.searchHere({ south: 33.2, west: 126.2, north: 33.3, east: 126.3 }));
  await screen.findByRole("button", { name: "등대 카페 담기" });
  expect(asked()[1]).toEqual({ q: "근처 커피숍", page: "1", south: "33.2", west: "126.2", north: "33.3", east: "126.3" });
});
