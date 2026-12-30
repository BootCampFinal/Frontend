import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Place, Tag } from "@/entities/place";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { TagDialog } from "./tag-dialog";

const on = { onMade: vi.fn(), onRemoved: vi.fn(), onChanged: vi.fn(), onClose: vi.fn() };
beforeEach(() => {
  server.mockReset();
  Object.values(on).forEach((each) => each.mockReset());
  vi.stubGlobal("fetch", server);
});

const night: Tag = { id: 26, name: "야경", code: "CUSTOM" };
const rain: Tag = { id: 27, name: "비 올 때", code: "CUSTOM" };
const first: Tag[] = [{ id: 21, name: "명소", code: "SIGHT" }, { id: 25, name: "기타", code: "ETC" }];
const places = [{ id: 1, tagId: 26 }, { id: 2, tagId: 26 }, { id: 3, tagId: 21 }] as Place[];

const dialog = (changed: Partial<ComponentProps<typeof TagDialog>> = {}) => (
  <TagDialog roomId={7} tags={[...first, night, rain]} places={places} {...on} {...changed} />
);
const input = () => screen.getByRole("textbox", { name: "새 태그 이름" });
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));

test("앞뒤 빈칸을 빼고 태그를 만든다", async () => {
  render(dialog());
  expect(input()).toHaveFocus();
  accept({ id: 28, version: 5 });
  await userEvent.type(input(), " 사진 명당 {Enter}");
  await waitFor(() => expect(on.onMade).toHaveBeenCalledExactlyOnceWith({ id: 28, name: "사진 명당", code: "CUSTOM" }, 5));
  expect(calls()).toEqual(["POST /api/rooms/7/tags"]);
  expect(sentBody()).toEqual({ name: "사진 명당" });
  expect(on.onChanged).toHaveBeenCalledOnce();
});

test("1~10자가 아니면 보내지 않고 알린다", async () => {
  render(dialog());
  await userEvent.type(input(), "  ");
  await press("넣기");
  expect(input()).toHaveAccessibleDescription("태그 이름을 적어 주세요.");
  await userEvent.type(input(), "겨울 바다 산책하기 좋은");
  expect(input()).toHaveAccessibleDescription("10자까지 적을 수 있어요. 3자만 줄여 주세요.");
  await press("넣기");
  expect(input()).toHaveFocus();
  expect(server).not.toHaveBeenCalled();
  await userEvent.type(input(), "{Backspace>3/}");
  expect(input()).not.toHaveAccessibleDescription();
  accept({ id: 28, version: 5 });
  await press("넣기");
  expect(sentBody()).toEqual({ name: "겨울 바다 산책하기" });
});

test("같은 이름이 있으면 이름 칸에, 다른 실패는 상자로 알리고 적은 것은 남긴다", async () => {
  render(dialog());
  await userEvent.type(input(), "야경");
  refuse(409, "CONFLICT");
  await press("넣기");
  await waitFor(() => expect(input()).toHaveAccessibleDescription("이미 있는 태그예요. 다른 이름을 적어 주세요."));
  expect(input()).toHaveFocus();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  await userEvent.type(input(), " 2");
  expect(input()).not.toHaveAccessibleDescription();
  refuse(500, "INTERNAL_ERROR");
  await press("넣기");
  expect(await screen.findByRole("alert")).toHaveTextContent("태그를 넣지 못했어요");
  expect(input()).toHaveValue("야경 2");
  expect(on.onMade).not.toHaveBeenCalled();
});

test("t33 처음부터 있는 태그에는 지우기 버튼이 없다", () => {
  const view = render(dialog());
  expect(screen.getAllByRole("listitem").map((row) => row.textContent)).toEqual(["야경2곳", "비 올 때0곳"]);
  expect(screen.getAllByRole("button", { name: /태그 지우기$/ })).toHaveLength(2);
  view.rerender(dialog({ tags: first }));
  expect(screen.getByText("아직 만든 태그가 없어요.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /지우기/ })).not.toBeInTheDocument();
});

test("t32 기타로 바뀔 곳의 수를 알리고 물은 뒤에 지운다", async () => {
  const view = render(dialog());
  await userEvent.type(input(), "적던 것");
  await press("야경 태그 지우기");
  expect(screen.getByRole("dialog", { name: "‘야경’ 태그를 지울까요?" })).toHaveTextContent("이 태그를 단 2곳은 ‘기타’로 바뀌어요.지운 태그는 되돌릴 수 없어요.");
  await press("그대로 두기");
  expect(input()).toHaveValue("적던 것");
  expect(server).not.toHaveBeenCalled();

  await press("야경 태그 지우기");
  refuse(500, "INTERNAL_ERROR");
  await press("태그 지우기");
  expect(await screen.findByRole("alert")).toHaveTextContent("태그를 지우지 못했어요");
  expect(on.onRemoved).not.toHaveBeenCalled();
  accept({ version: 6 });
  await press("다시 지우기");
  await waitFor(() => expect(on.onRemoved).toHaveBeenCalledExactlyOnceWith(night, 6));
  expect(calls()).toEqual(["DELETE /api/rooms/7/tags/26", "DELETE /api/rooms/7/tags/26"]);
  view.rerender(dialog({ tags: [...first, rain] }));
  expect(screen.getByRole("dialog", { name: "태그 고치기" })).toBeInTheDocument();
  expect(input()).toHaveFocus();
});

test("다른 사람이 먼저 지운 태그는 지운 것으로 보고, 단 곳이 없으면 바뀔 곳을 말하지 않는다", async () => {
  render(dialog());
  await press("비 올 때 태그 지우기");
  expect(screen.getByRole("dialog")).not.toHaveTextContent("기타");
  refuse(404, "NOT_FOUND");
  await press("태그 지우기");
  await waitFor(() => expect(on.onRemoved).toHaveBeenCalledExactlyOnceWith(rain, undefined));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
