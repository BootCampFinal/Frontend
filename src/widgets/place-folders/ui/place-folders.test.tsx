import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import type { Folder, Place, Tag } from "@/entities/place";
import type { FoundPlace } from "@/features/search-place";
import { accept, answer, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { PlaceList } from "./place-list";
import { PlaceSearch } from "./place-search";

const onChanged = vi.fn();

beforeEach(() => {
  server.mockReset();
  onChanged.mockReset();
  localStorage.clear();
  vi.stubGlobal("fetch", server);
});

const basic: Folder = { id: 11, name: "기본 폴더", isDefault: true };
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
  return render(<PlaceSearch roomId={7} folders={folders} places={places} onBack={vi.fn()} onChanged={onChanged} />);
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
  second.rerender(<PlaceSearch roomId={7} folders={[basic]} places={[]} onBack={vi.fn()} onChanged={onChanged} />);
  expect(screen.getByRole("combobox")).toHaveDisplayValue("기본 폴더");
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
  await userEvent.click(retry);
  expect(await screen.findAllByText("검색 결과가 없습니다")).toHaveLength(2); // 하나는 화면 읽기 프로그램용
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
  const props = { roomId: 7, folders: [basic, sea], tags, places, editable: true, backFromSearch: false, onSearch: vi.fn(), onChanged };
  return render(<PlaceList {...props} {...changed} />);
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
    <PlaceList roomId={7} folders={[basic, sea]} tags={tags} places={places} editable backFromSearch={false} onSearch={vi.fn()} onChanged={onChanged} />,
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

test("보기만 하는 사람은 폴더를 골라 볼 수만 있다", async () => {
  openList({ editable: false });
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  await userEvent.click(screen.getByRole("button", { name: "바다" }));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["전체", "바다"]);
});
