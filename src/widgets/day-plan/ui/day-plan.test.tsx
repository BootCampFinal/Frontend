import { DndContext } from "@dnd-kit/core";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Place } from "@/entities/place";
import type { Day, PlanItem } from "@/entities/plan-item";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { Toast, type ToastContent } from "@/shared/ui";
import { DayPlan } from "./day-plan";

const onChanged = vi.fn();
const onSaveStatus = vi.fn();

beforeEach(() => {
  server.mockReset();
  onChanged.mockReset();
  vi.stubGlobal("fetch", server);
});

const NAMES = ["부산역", "감천문화마을", "흰여울문화마을", "전포카페거리"];
const places = NAMES.map(
  (name, index): Place => ({
    id: index + 1, name, folderId: 11, tagId: 21, address: null, latitude: 35.1, longitude: 129,
    description: null, source: "MANUAL", publicPlaceId: null, createdByNickname: "영희",
  }),
);
const item = (id: number, dayNumber: Day, position: number, placeId = id): PlanItem => ({
  id, dayNumber, position, placeId, startTime: null, memo: null, createdByNickname: "영희",
});
const first = [item(1, 1, 0), item(2, 1, 1), item(3, 1, 2), item(4, 2, 0)];
const dates = ["2027-01-22", "2027-01-23", "2027-01-24"];

type Changed = Partial<Parameters<typeof DayPlan>[0]>;

function Screen(changed: Changed) {
  const [toast, setToast] = useState<ToastContent>();
  return (
    <>
      <DndContext>
        <DayPlan
          roomId={7} version={1} dates={dates} items={first} places={places} tags={[]} day={1} editable
          onPickDay={vi.fn()} onToast={setToast} onSaveStatus={onSaveStatus} onChanged={onChanged} {...changed}
        />
      </DndContext>
      <Toast toast={toast} onToast={setToast} />
    </>
  );
}
const names = (day: string) =>
  within(screen.getByRole("region", { name: day })).queryAllByRole("listitem").map((card) => card.textContent);
const openMenu = (name: string) => userEvent.click(screen.getByRole("button", { name: `${name} 메뉴` }));
const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const menuItems = () => within(screen.getByRole("dialog")).getAllByRole("button").map((button) => button.textContent);

const always = ["시각과 메모 적기", "일정에서 빼기"];

test.each([
  ["감천문화마을", ["위로 옮기기", "아래로 옮기기", "다른 날로 옮기기", ...always]],
  ["부산역", ["아래로 옮기기", "다른 날로 옮기기", ...always]],
  ["흰여울문화마을", ["위로 옮기기", "다른 날로 옮기기", ...always]],
  ["전포카페거리", ["다른 날로 옮기기", ...always]],
])("누를 수 없는 것은 메뉴에 없다: %s", async (name, expected) => {
  render(<Screen />);
  await openMenu(name);
  expect(menuItems()).toEqual(expected);
});

test("날짜를 정하지 않은 회의실에서는 다른 날로 옮길 수 없다", async () => {
  render(<Screen dates={[]} items={[item(1, null, 0), item(2, null, 1)]} />);
  await openMenu("부산역");
  expect(menuItems()).toEqual(["아래로 옮기기", ...always]);
});

test("날짜를 정하지 않은 회의실에 하나만 담았어도 메뉴가 있다", async () => {
  render(<Screen dates={[]} items={[item(1, null, 0)]} />);
  await openMenu("부산역");
  expect(menuItems()).toEqual(always);
});

test("위아래로 옮기면 저장을 기다리지 않고 바뀌고, 어느 항목 앞인지를 보낸다", async () => {
  render(<Screen />);
  await openMenu("흰여울문화마을");
  accept({ id: 3, version: 2, skippedFields: [] });
  await press("위로 옮기기");
  expect(names("1일차")).toEqual(["1부산역", "2흰여울문화마을", "3감천문화마을"]);
  expect(screen.getByRole("button", { name: "흰여울문화마을 메뉴" })).toHaveFocus();
  await waitFor(() => expect(onChanged).toHaveBeenCalledOnce());
  expect(calls()).toEqual(["PUT /api/rooms/7/plan-items/3/position"]);
  expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: 2 });

  accept({ id: 3, version: 3, skippedFields: [] });
  await openMenu("흰여울문화마을");
  await press("아래로 옮기기");
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
  await waitFor(() => expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: null }));
  expect(screen.getAllByRole("status").at(-1)).toBeEmptyDOMElement(); // 위아래로 옮길 때는 알리지 않는다
});

test("다른 날로 옮기면 그날의 맨 끝에 놓고 알린다. 지금 있는 날은 고를 수 없다", async () => {
  render(<Screen />);
  await openMenu("감천문화마을");
  await press("다른 날로 옮기기");
  const dialog = screen.getByRole("dialog", { name: "어느 날로 옮길까요?" });
  expect(within(dialog).getAllByRole("radio").map((radio) => radio.closest("label")?.textContent)).toEqual([
    "2일차1월 23일 토1곳", "3일차1월 24일 일0곳", "날짜 미정나중에 정하기0곳",
  ]);
  accept({ id: 2, version: 2, skippedFields: [] });
  await press("2일차로 옮기기");
  expect(names("1일차")).toEqual(["1부산역", "2흰여울문화마을"]);
  expect(names("2일차")).toEqual(["1전포카페거리", "2감천문화마을"]);
  expect(screen.getByRole("button", { name: "감천문화마을 메뉴" })).toHaveFocus();
  expect(await screen.findByText("감천문화마을 · 2일차로 옮겼어요")).toBeInTheDocument();
  expect(sentBody()).toEqual({ dayNumber: 2, beforeItemId: null });
});

test("날짜 미정으로 옮기면 숨어 있던 칸이 보인다", async () => {
  render(<Screen />);
  expect(screen.queryByRole("region", { name: "날짜 미정" })).not.toBeInTheDocument();
  await openMenu("전포카페거리");
  await press("다른 날로 옮기기");
  await userEvent.click(screen.getByRole("radio", { name: /날짜 미정/ }));
  accept({ id: 4, version: 2, skippedFields: [] });
  await press("날짜 미정으로 옮기기");
  expect(names("날짜 미정")).toEqual(["1전포카페거리"]);
  expect(await screen.findByText("전포카페거리 · 날짜 미정으로 옮겼어요")).toBeInTheDocument();
});

test("저장하지 못하면 전 자리로 돌아가고, 다시 하기를 누르면 다시 옮긴다", async () => {
  render(<Screen />);
  await openMenu("부산역");
  refuse(500, "INTERNAL_ERROR");
  await press("아래로 옮기기");
  expect(await screen.findByText("저장하지 못해서 순서를 제자리로 돌렸어요")).toBeInTheDocument();
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
  expect(onChanged).toHaveBeenCalledOnce();
  accept({ id: 1, version: 2, skippedFields: [] });
  await press("다시 하기");
  expect(names("1일차")).toEqual(["1감천문화마을", "2부산역", "3흰여울문화마을"]);
  expect(screen.queryByText(/저장하지 못해서/)).not.toBeInTheDocument();
  await waitFor(() => expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: 3 }));
});

test("저장한 것은 새 회의실 상태가 올 때까지만 겹쳐 그린다", async () => {
  const { rerender } = render(<Screen />);
  await openMenu("부산역");
  accept({ id: 1, version: 5, skippedFields: [] });
  await press("아래로 옮기기");
  await waitFor(() => expect(onChanged).toHaveBeenCalled());
  rerender(<Screen version={4} />); // 내가 옮기기 전의 상태가 늦게 왔다
  expect(names("1일차")).toEqual(["1감천문화마을", "2부산역", "3흰여울문화마을"]);
  rerender(<Screen version={6} />); // 그 뒤에 다른 일행이 되돌려 놓았다
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
});

test("빨리 여러 번 옮겨도 앞의 저장이 끝난 뒤에 다음 것을 보낸다", async () => {
  render(<Screen />);
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  accept({ id: 1, version: 3, skippedFields: [] });
  await openMenu("부산역");
  await press("아래로 옮기기");
  await openMenu("부산역");
  await press("아래로 옮기기");
  expect(names("1일차")).toEqual(["1감천문화마을", "2흰여울문화마을", "3부산역"]);
  expect(calls()).toHaveLength(1);
  await act(async () => resolve(Response.json({ success: true, data: { id: 1, version: 2, skippedFields: [] }, error: null })));
  await waitFor(() => expect(calls()).toHaveLength(2));
  expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: null });
});

/** 1일차의 부산역을 저장이 끝나기 전에 두 번 아래로 옮긴다. */
async function moveDownTwice() {
  render(<Screen />);
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await openMenu("부산역");
  await press("아래로 옮기기");
  await openMenu("부산역");
  await press("아래로 옮기기");
  return () =>
    act(async () => resolve(Response.json({ success: false, data: null, error: { code: "INTERNAL_ERROR" } }, { status: 500 })));
}

test("앞의 저장만 실패하고 같은 것을 또 옮겼으면 「다시 하기」가 뜨지 않는다", async () => {
  const failFirst = await moveDownTwice();
  accept({ id: 1, version: 2, skippedFields: [] });
  await failFirst();
  await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(2));
  expect(names("1일차")).toEqual(["1감천문화마을", "2흰여울문화마을", "3부산역"]);
  expect(screen.getAllByRole("status").at(-1)).toBeEmptyDOMElement();
});

test("둘 다 실패하면 마지막에 놓으려던 자리로 다시 옮긴다", async () => {
  const failFirst = await moveDownTwice();
  refuse(500, "INTERNAL_ERROR");
  await failFirst();
  accept({ id: 1, version: 2, skippedFields: [] });
  await userEvent.click(await screen.findByRole("button", { name: "다시 하기" }));
  expect(names("1일차")).toEqual(["1감천문화마을", "2흰여울문화마을", "3부산역"]);
  await waitFor(() => expect(calls()).toHaveLength(3));
  expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: null });
});

test("앞의 저장이 실패한 사이 다른 것을 옮겼으면 실패를 알린다", async () => {
  render(<Screen />);
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  accept({ id: 3, version: 2, skippedFields: [] });
  await openMenu("부산역");
  await press("아래로 옮기기");
  await openMenu("흰여울문화마을");
  await press("위로 옮기기");
  await act(async () => resolve(Response.json({ success: false, data: null, error: { code: "INTERNAL_ERROR" } }, { status: 500 })));
  expect(await screen.findByRole("button", { name: "다시 하기" })).toBeInTheDocument();
});

test("고르는 사이 다른 일행이 지우면 창이 닫힌다", async () => {
  const { rerender } = render(<Screen />);
  await openMenu("부산역");
  await press("다른 날로 옮기기");
  rerender(<Screen version={2} items={first.slice(1)} />);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("보기만 하는 사람은 옮기거나 고치거나 뺄 수 없지만 시각과 메모는 보인다", () => {
  render(<Screen editable={false} items={[{ ...first[0], startTime: "13:00", memo: "편한 신발" }, ...first.slice(1)]} />);
  expect(names("1일차")[0]).toBe("1부산역13:00편한 신발");
  expect(names("1일차")).toHaveLength(3);
  expect(screen.queryByRole("button", { name: /메뉴/ })).not.toBeInTheDocument();
});

test("일정에서 빼면 묻지 않고 바로 빠지고, 초점은 옆 카드로 간다", async () => {
  render(<Screen />);
  accept({ undoId: 303, version: 2 });
  await openMenu("감천문화마을");
  await press("일정에서 빼기");
  expect(names("1일차")).toEqual(["1부산역", "2흰여울문화마을"]);
  expect(screen.getByRole("button", { name: "흰여울문화마을 메뉴" })).toHaveFocus();
  expect(await screen.findByText("감천문화마을을 1일차에서 뺐어요. 후보지에는 남아 있어요")).toBeInTheDocument();
  expect(calls()).toEqual(["DELETE /api/rooms/7/plan-items/2"]);
  expect(onChanged).toHaveBeenCalledOnce();
  expect(screen.queryByRole("button", { name: "되돌리기" })).not.toBeInTheDocument();
  expect(onSaveStatus.mock.calls.flat()).toEqual(["idle", "saving", "idle"]);
});

test("날짜 미정 칸의 마지막 하나를 빼면 칸이 숨는다", async () => {
  render(<Screen items={[...first, item(5, null, 0, 4)]} />);
  accept({ undoId: 303, version: 2 });
  await userEvent.click(within(screen.getByRole("region", { name: "날짜 미정" })).getByRole("button", { name: /메뉴/ }));
  await press("일정에서 빼기");
  expect(screen.queryByRole("region", { name: "날짜 미정" })).not.toBeInTheDocument();
  expect(await screen.findByText("전포카페거리를 날짜 미정에서 뺐어요. 후보지에는 남아 있어요")).toBeInTheDocument();
});

test("빼지 못하면 카드가 돌아오고 다시 할 수 있다", async () => {
  render(<Screen />);
  refuse(500, "INTERNAL_ERROR");
  await openMenu("부산역");
  await press("일정에서 빼기");
  expect(await screen.findByText("일정에서 빼지 못했어요")).toBeInTheDocument();
  expect(names("1일차")).toHaveLength(3);
  accept({ undoId: 303, version: 2 });
  await press("다시 하기");
  expect(names("1일차")).toEqual(["1감천문화마을", "2흰여울문화마을"]);
});

test("다른 사람이 먼저 뺀 것도 뺀 것으로 알린다", async () => {
  render(<Screen />);
  refuse(404, "NOT_FOUND");
  await openMenu("부산역");
  await press("일정에서 빼기");
  expect(await screen.findByText(/부산역을 1일차에서 뺐어요/)).toBeInTheDocument();
});

test("옮기는 저장이 끝난 뒤에 빼고, 뺀 것의 옮기기 실패는 알리지 않는다", async () => {
  render(<Screen />);
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  accept({ undoId: 303, version: 2 });
  await openMenu("부산역");
  await press("아래로 옮기기");
  await openMenu("부산역");
  await press("일정에서 빼기");
  expect(calls()).toHaveLength(1);
  await act(async () => resolve(Response.json({ success: false, data: null, error: { code: "INTERNAL_ERROR" } }, { status: 500 })));
  expect(await screen.findByText(/부산역을 1일차에서 뺐어요/)).toBeInTheDocument();
  expect(calls()).toHaveLength(2);
  expect(names("1일차")).toEqual(["1감천문화마을", "2흰여울문화마을"]);
});

test("t42 같은 곳을 두 날짜에 담았으면 고른 항목의 시각과 메모만 열린다", async () => {
  render(<Screen items={[{ ...item(1, 1, 0), startTime: "13:00", memo: "점심" }, { ...item(9, 2, 0, 1), memo: "저녁" }]} />);
  await userEvent.click(within(screen.getByRole("region", { name: "2일차" })).getByRole("button", { name: "부산역 메뉴" }));
  await press("시각과 메모 적기");
  const dialog = screen.getByRole("dialog", { name: "부산역" });
  expect(dialog).toHaveTextContent("2일차 · 1월 23일 토");
  expect(within(dialog).getByRole("textbox")).toHaveValue("저녁");
  accept({ id: 9, version: 2, skippedFields: [] });
  await userEvent.type(within(dialog).getByRole("textbox"), "!");
  await press("다 했어요");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(calls()).toEqual(["PATCH /api/rooms/7/plan-items/9"]);
  expect(sentBody()).toEqual({ memo: "저녁!" });
  await waitFor(() => expect(onSaveStatus).toHaveBeenLastCalledWith("idle"));
});

test("고치는 창에서도 뺄 수 있고, 내가 뺀 것은 다른 사람이 뺐다고 하지 않는다", async () => {
  const { rerender } = render(<Screen />);
  await openMenu("전포카페거리");
  await press("시각과 메모 적기");
  accept({ undoId: 303, version: 2 });
  await press("일정에서 빼기");
  expect(names("2일차")).toEqual([]);
  expect(await screen.findByText(/전포카페거리를 2일차에서 뺐어요/)).toBeInTheDocument();
  rerender(<Screen version={2} items={first.slice(0, 3)} />);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("고치는 사이 다른 사람이 빼면 알리고, 닫으면 다시 뜨지 않는다", async () => {
  const { rerender } = render(<Screen />);
  await openMenu("부산역");
  await press("시각과 메모 적기");
  rerender(<Screen version={2} items={first.slice(1)} />);
  expect(screen.getByRole("dialog", { name: "다른 사람이 이 장소를 먼저 뺐어요" })).toBeInTheDocument();
  await userEvent.click(screen.getAllByRole("button", { name: "닫기" })[1]);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("고치는 사이 보기만 할 수 있게 바뀌면 창이 닫힌다", async () => {
  const { rerender } = render(<Screen />);
  await openMenu("부산역");
  await press("시각과 메모 적기");
  rerender(<Screen editable={false} />);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

/** 1일차의 부산역과 흰여울, 2일차의 전포만 명소다. 1일차의 감천은 음식점이다. */
const sights: Changed = {
  tags: [{ id: 21, name: "명소", code: "SIGHT" }, { id: 22, name: "음식점", code: "FOOD" }],
  places: places.map((place) => (place.id === 2 ? { ...place, tagId: 22 } : place)),
};
const onlySights = { day: "all", tagId: 21 } as const;

test("태그로 골라 본 채 빼면 숨은 카드를 건너뛰고 보이는 옆 카드로 초점이 간다", async () => {
  render(<Screen {...sights} filter={onlySights} />);
  accept({ undoId: 303, version: 2 });
  await openMenu("부산역");
  await press("일정에서 빼기");
  expect(names("1일차")).toEqual(["2흰여울문화마을명소"]);
  expect(screen.getByRole("button", { name: "흰여울문화마을 메뉴" })).toHaveFocus();
});

test("태그로 골라 본 채 그날의 마지막을 빼면 날이 숨고, 초점은 남은 첫 날로 간다", async () => {
  render(<Screen {...sights} filter={onlySights} />);
  accept({ undoId: 303, version: 2 });
  await openMenu("전포카페거리");
  await press("일정에서 빼기");
  expect(screen.queryByRole("region", { name: "2일차" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^1일차/ })).toHaveFocus();
});

test("시각과 메모를 적는 사이 태그나 날짜를 바꿔도 적던 글이 그대로다", async () => {
  const { rerender } = render(<Screen {...sights} filter={onlySights} />);
  await openMenu("부산역");
  await press("시각과 메모 적기");
  accept({ id: 1, version: 2, skippedFields: [] });
  await userEvent.type(screen.getByRole("textbox", { name: "메모" }), "편한 신발");
  rerender(<Screen {...sights} filter={{ day: 2, tagId: 22 }} />);
  expect(screen.queryByRole("region", { name: "1일차" })).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "메모" })).toHaveValue("편한 신발");
  await press("다 했어요");
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(sentBody()).toEqual({ memo: "편한 신발" });
});
