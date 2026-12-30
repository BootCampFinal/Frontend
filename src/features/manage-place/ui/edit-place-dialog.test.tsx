import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Place, Tag } from "@/entities/place";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { EditPlaceDialog } from "./edit-place-dialog";

const on = { onStatus: vi.fn(), onChanged: vi.fn(), onClose: vi.fn() };

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  server.mockReset();
  Object.values(on).forEach((each) => each.mockReset());
  vi.stubGlobal("fetch", server);
});
afterEach(() => {
  vi.useRealTimers();
});

const place: Place = {
  id: 3, name: "해운대", tagId: 21, folderId: 11, address: "해운대구 우동", latitude: 35, longitude: 129,
  description: "해 질 때쯤", source: "PIN", publicPlaceId: null, createdByNickname: "영희",
};
const tags: Tag[] = [{ id: 21, name: "명소", code: "SIGHT" }, { id: 23, name: "카페", code: "CAFE" }];
const saved = (version = 2) => accept({ id: 3, version, skippedFields: [] });

type Changed = { version?: number; gone?: boolean; tags?: Tag[] } & Partial<Place>;
const dialog = ({ version = 1, gone = false, tags: now = tags, ...changed }: Changed = {}) => (
  <EditPlaceDialog roomId={7} version={version} place={{ ...place, ...changed }} tags={now} gone={gone} tagDialog={tagDialog} {...on} />
);

/** 태그 창은 manage-tag의 테스트에서 본다. */
const tagDialog: Parameters<typeof EditPlaceDialog>[0]["tagDialog"] = ({ onPick, onClose }) => (
  <>
    <button onClick={() => onPick(23)}>만들었다고 치기</button>
    <button onClick={onClose}>태그 창 닫기</button>
  </>
);

const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
const press = (name: string) => user.click(screen.getByRole("button", { name }));
const name = () => screen.getByRole("textbox", { name: "이름" });
const description = () => screen.getByRole("textbox", { name: "설명" });
const type = (box: HTMLElement, value: string) => fireEvent.change(box, { target: { value } });
const pause = () => act(() => vi.advanceTimersByTimeAsync(500));

test("저장 버튼 없이 고친 칸만 보낸다", async () => {
  render(dialog());
  expect(name()).toHaveFocus();
  saved();
  type(name(), " 해운대 바다 ");
  expect(calls()).toEqual([]);
  await pause();
  expect(calls()).toEqual(["PATCH /api/rooms/7/places/3"]);
  expect(sentBody()).toEqual({ name: "해운대 바다" });
  expect(on.onStatus).toHaveBeenLastCalledWith("saved");
  expect(on.onChanged).toHaveBeenCalledOnce();
  saved(3);
  type(description(), "");
  await pause();
  expect(sentBody()).toEqual({ description: null });
  saved(4);
  await press("카페");
  await pause();
  expect(sentBody()).toEqual({ tagId: 23 });
  expect(screen.getByRole("button", { name: "카페", pressed: true })).toBeInTheDocument();
});

test("골라 둔 태그를 다시 누르면 보내지 않는다", async () => {
  render(dialog());
  await press("명소");
  await pause();
  expect(calls()).toEqual([]);
});

test("이름을 비우거나 설명이 길면 그 칸은 보내지 않고 알린다. 다른 칸은 저장한다", async () => {
  render(dialog());
  type(name(), " ");
  type(description(), "가".repeat(512));
  await pause();
  expect(calls()).toEqual([]);
  expect(name()).toHaveAccessibleDescription("장소 이름을 적어 주세요.");
  expect(description()).toHaveAccessibleDescription("500자까지 적을 수 있어요. 12자만 줄여 주세요.");
  expect(screen.getByText("512 / 500")).toBeInTheDocument();
  saved();
  await press("카페");
  await pause();
  expect(sentBody()).toEqual({ tagId: 23 });
  await press("다 했어요");
  expect(screen.getByRole("dialog")).toHaveAccessibleName("아직 저장하지 못한 것이 있어요");
  await press("계속 적기");
  expect(name()).toHaveFocus();
  expect(on.onClose).not.toHaveBeenCalled();
});

test("저장하지 못하면 적은 글이 남고, 다시 저장하기로 보낼 수 있다", async () => {
  render(dialog());
  refuse(500, "INTERNAL_ERROR");
  type(description(), "겉옷 챙기기");
  await pause();
  expect(screen.getByRole("alert")).toHaveTextContent("저장하지 못했어요적은 내용은 그대로 있어요. 다시 눌러 주세요.");
  expect(screen.queryByRole("button", { name: "다 했어요" })).not.toBeInTheDocument();
  expect(description()).toHaveValue("겉옷 챙기기");
  saved();
  await press("다시 저장하기");
  await pause();
  expect(sentBody()).toEqual({ description: "겉옷 챙기기" });
  await press("다 했어요");
  expect(on.onClose).toHaveBeenCalledOnce();
});

test("t45 다른 사람이 같은 이름을 고쳐도 입력 중인 칸은 그대로고, 나중에 받은 것이 두 화면에 똑같이 보인다", async () => {
  const { rerender } = render(dialog());
  type(name(), "내가 고친 이름");
  rerender(dialog({ version: 2, name: "민수가 고친 이름", description: "민수의 설명" }));
  expect(name()).toHaveValue("내가 고친 이름");
  expect(description()).toHaveValue("민수의 설명"); // 고치지 않은 칸은 바로 바뀐다
  saved(3);
  await user.tab();
  await pause();
  expect(sentBody()).toEqual({ name: "내가 고친 이름" });
  rerender(dialog({ version: 4, name: "민수가 또 고친 이름" }));
  expect(name()).toHaveValue("민수가 또 고친 이름");
});

test("고치는 사이 지워지면 알리고, 적던 설명을 복사할 수 있다. 그 뒤로는 저장하지 않는다", async () => {
  const { rerender } = render(dialog());
  type(description(), "겉옷 챙기기");
  rerender(dialog({ gone: true }));
  expect(screen.getByRole("dialog")).toHaveAccessibleName("다른 사람이 이 장소를 먼저 지웠어요");
  expect(screen.getByRole("dialog")).toHaveTextContent("해운대 설명겉옷 챙기기");
  await pause();
  expect(calls()).toEqual([]);
  await press("설명 복사하기");
  expect(await navigator.clipboard.readText()).toBe("겉옷 챙기기");
  // 되돌려도 고치는 창으로 돌아가지 않는다. 멈춘 저장이 「저장됨」으로 보이면 적은 글을 잃는다
  rerender(dialog({ version: 3 }));
  expect(screen.getByRole("dialog")).toHaveAccessibleName("다른 사람이 이 장소를 먼저 지웠어요");
  expect(screen.getByRole("status")).toHaveTextContent("설명을 복사했어요.");
});

test("새 태그를 만들고 돌아오면 그 태그를 저장하고, 적던 글은 그대로다", async () => {
  render(dialog());
  type(description(), "가".repeat(501)); // 저장할 수 없는 글
  await press("새 태그");
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  await press("태그 창 닫기");
  expect(screen.getByRole("button", { name: "새 태그" })).toHaveFocus();
  expect(description()).toHaveValue("가".repeat(501));
  expect(calls()).toEqual([]);

  await press("새 태그");
  saved();
  await press("만들었다고 치기");
  await pause();
  expect(screen.getByRole("button", { name: "카페", pressed: true })).toBeInTheDocument();
  expect(calls()).toEqual(["PATCH /api/rooms/7/places/3"]);
  expect(sentBody()).toMatchObject({ tagId: 23 });
});

test("저장하지 못한 태그가 지워지면 기타로 바꿔 적은 글과 함께 저장한다", async () => {
  const withEtc = [...tags, { id: 25, name: "기타", code: "ETC" }];
  const { rerender } = render(dialog({ tags: withEtc }));
  refuse(500, "INTERNAL_ERROR");
  type(description(), "겉옷 챙기기");
  await press("카페");
  await pause();
  expect(screen.getByRole("alert")).toBeInTheDocument();
  const before = calls().length;
  saved(3);
  rerender(dialog({ version: 2, tags: withEtc.filter(({ id }) => id !== 23) }));
  expect(screen.getByRole("button", { name: "기타", pressed: true })).toBeInTheDocument();
  await pause();
  expect(sentBody()).toEqual({ description: "겉옷 챙기기", tagId: 25 });
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(calls()).toHaveLength(before + 1);
});

test("태그 창이 떠 있는 동안 다른 사람이 지우면 알린다", async () => {
  const view = render(dialog());
  await press("새 태그");
  view.rerender(dialog({ gone: true }));
  expect(screen.getByRole("heading", { name: "다른 사람이 이 장소를 먼저 지웠어요" })).toBeInTheDocument();
});
