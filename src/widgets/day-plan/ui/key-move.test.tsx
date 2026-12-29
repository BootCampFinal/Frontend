import { DndContext } from "@dnd-kit/core";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import type { Place } from "@/entities/place";
import type { Day, PlanItem } from "@/entities/plan-item";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { Toast, type ToastContent } from "@/shared/ui";
import { DayPlan } from "./day-plan";

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
  Element.prototype.scrollIntoView = vi.fn();
});

const places = ["부산역", "감천문화마을", "흰여울문화마을", "전포카페거리"].map(
  (name, index): Place => ({
    id: index + 1, name, folderId: 11, tagId: index === 1 ? 22 : 21, address: null, latitude: 35.1, longitude: 129,
    description: null, source: "MANUAL", publicPlaceId: null, createdByNickname: "영희",
  }),
);
const tags = [{ id: 21, name: "명소", code: "SIGHT" }, { id: 22, name: "음식점", code: "FOOD" }] as const;
const item = (id: number, dayNumber: Day, position: number): PlanItem => ({
  id, dayNumber, position, placeId: id, startTime: null, memo: null, createdByNickname: "영희",
});
const first = [item(1, 1, 0), item(2, 1, 1), item(3, 1, 2), item(4, 2, 0)];
const onSaveStatus = vi.fn(), onChanged = vi.fn();

function Screen(changed: Partial<Parameters<typeof DayPlan>[0]>) {
  const [toast, setToast] = useState<ToastContent>();
  return (
    <>
      <DndContext>
        <DayPlan
          roomId={7} version={1} dates={["2027-01-22", "2027-01-23"]} items={first} places={places} tags={[]} day={1} editable
          onPickDay={vi.fn()} onToast={setToast} onSaveStatus={onSaveStatus} onChanged={onChanged} {...changed}
        />
      </DndContext>
      <Toast toast={toast} onToast={setToast} />
      <button>다른 곳</button>
    </>
  );
}
const names = (day: string) =>
  within(screen.getByRole("region", { name: day })).queryAllByRole("listitem").map((card) => card.textContent);
const grip = (name: string) => screen.getByRole("button", { name: `${name} 옮기기` });
const GUIDE = "↑ ↓ 로 옮기고, 스페이스로 놓아요. 그만두려면 Esc";

test("스페이스로 들고 화살표로 옮긴 다음 스페이스로 놓으면 한 번만 저장한다", async () => {
  render(<Screen />);
  grip("흰여울문화마을").focus();
  await userEvent.keyboard(" ");
  expect(screen.getByText(GUIDE)).toBeInTheDocument();
  await userEvent.keyboard("{ArrowUp}{ArrowUp}");
  expect(names("1일차")).toEqual(["1흰여울문화마을", "2부산역", "3감천문화마을"]);
  expect(screen.getByText("흰여울문화마을, 1일차 1번")).toBeInTheDocument();
  expect(grip("흰여울문화마을")).toHaveFocus();
  expect(calls()).toEqual([]);
  accept({ id: 3, version: 2, skippedFields: [] });
  await userEvent.keyboard(" ");
  expect(screen.queryByText(GUIDE)).not.toBeInTheDocument();
  expect(names("1일차")).toEqual(["1흰여울문화마을", "2부산역", "3감천문화마을"]);
  await waitFor(() => expect(calls()).toEqual(["PUT /api/rooms/7/plan-items/3/position"]));
  expect(sentBody()).toEqual({ dayNumber: 1, beforeItemId: 1 });
});

test("날의 끝을 넘으면 옆 날로 가고, 초점이 따라간다", async () => {
  render(<Screen />);
  grip("흰여울문화마을").focus();
  await userEvent.keyboard(" {ArrowDown}");
  expect(names("2일차")).toEqual(["1흰여울문화마을", "2전포카페거리"]);
  expect(grip("흰여울문화마을")).toHaveFocus();
  accept({ id: 3, version: 2, skippedFields: [] });
  await userEvent.keyboard(" ");
  await waitFor(() => expect(sentBody()).toEqual({ dayNumber: 2, beforeItemId: 4 }));
});

test("첫날의 처음에서 위로 가면 숨어 있던 날짜 미정 칸이 나온다", async () => {
  render(<Screen />);
  grip("부산역").focus();
  await userEvent.keyboard(" {ArrowUp}{ArrowUp}");
  expect(names("날짜 미정")).toEqual(["1부산역"]);
});

test("Esc를 누르면 저장하지 않고 제자리로 돌아간다", async () => {
  render(<Screen />);
  grip("흰여울문화마을").focus();
  await userEvent.keyboard(" {ArrowDown}{Escape}");
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
  expect(grip("흰여울문화마을")).toHaveFocus();
  expect(calls()).toEqual([]);
  expect(screen.queryByText(GUIDE)).not.toBeInTheDocument();
});

test("다른 곳으로 가면 옮기기를 그만두고 초점을 붙잡지 않는다", async () => {
  render(<Screen />);
  grip("흰여울문화마을").focus();
  await userEvent.keyboard(" {ArrowUp}");
  await userEvent.click(screen.getByRole("button", { name: "다른 곳" }));
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
  expect(screen.getByRole("button", { name: "다른 곳" })).toHaveFocus();
  expect(calls()).toEqual([]);
});

test("제자리에 놓으면 저장하지 않는다", async () => {
  render(<Screen />);
  grip("감천문화마을").focus();
  await userEvent.keyboard(" {ArrowUp}{ArrowDown} ");
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
  expect(calls()).toEqual([]);
});

test("저장하지 못하면 전 자리로 돌아가고 알린다", async () => {
  render(<Screen />);
  grip("감천문화마을").focus();
  refuse(500, "INTERNAL_ERROR");
  await userEvent.keyboard(" {ArrowUp} ");
  expect(await screen.findByText("저장하지 못해서 순서를 제자리로 돌렸어요")).toBeInTheDocument();
  expect(names("1일차")).toEqual(["1부산역", "2감천문화마을", "3흰여울문화마을"]);
});

test("옮기는 사이 다른 일행이 지우면 안내도 사라진다", async () => {
  const { rerender } = render(<Screen />);
  grip("감천문화마을").focus();
  await userEvent.keyboard(" {ArrowUp}");
  rerender(<Screen version={2} items={first.filter(({ id }) => id !== 2)} />);
  expect(names("1일차")).toEqual(["1부산역", "2흰여울문화마을"]);
  expect(screen.queryByText(GUIDE)).not.toBeInTheDocument();
});

test("태그로 골라 보는 중에는 보이는 카드를 기준으로 옮긴다", async () => {
  render(<Screen tags={[...tags]} filter={{ day: "all", tagId: 21 }} />);
  expect(names("1일차")).toEqual(["1부산역명소", "3흰여울문화마을명소"]);
  grip("흰여울문화마을").focus();
  await userEvent.keyboard(" {ArrowUp}");
  expect(names("1일차")).toEqual(["1흰여울문화마을명소", "2부산역명소"]);
});

test("태그로 골라 볼 때 제자리에 놓으면 숨은 카드와의 순서도 그대로다", async () => {
  render(<Screen tags={[...tags]} filter={{ day: "all", tagId: 21 }} />);
  grip("부산역").focus();
  await userEvent.keyboard(" {ArrowDown}");
  expect(names("1일차")).toEqual(["2흰여울문화마을명소", "3부산역명소"]);
  await userEvent.keyboard("{ArrowUp}");
  expect(names("1일차")).toEqual(["1부산역명소", "3흰여울문화마을명소"]);
  await userEvent.keyboard(" ");
  expect(calls()).toEqual([]);
});

test("태그로 골라 볼 때 하나뿐인 날에서 옆 날로 갔다가 돌아올 수 있다", async () => {
  render(<Screen tags={[...tags]} filter={{ day: "all", tagId: 21 }} items={[item(2, 1, 0), item(1, 1, 1), item(4, 2, 0)]} />);
  grip("부산역").focus();
  await userEvent.keyboard(" {ArrowDown}");
  expect(names("2일차")).toEqual(["1부산역명소", "2전포카페거리명소"]);
  await userEvent.keyboard("{ArrowUp}");
  expect(names("1일차")).toEqual(["2부산역명소"]);
  expect(grip("부산역")).toHaveFocus();
  await userEvent.keyboard(" ");
  expect(calls()).toEqual([]);
});

test("들고 있는 카드를 다른 일행이 다른 날로 옮기면 옮기기를 끝낸다", async () => {
  const { rerender } = render(<Screen />);
  grip("감천문화마을").focus();
  await userEvent.keyboard(" ");
  rerender(<Screen version={2} items={[item(1, 1, 0), item(3, 1, 1), item(4, 2, 0), item(2, 2, 1)]} />);
  expect(names("2일차")).toEqual(["1전포카페거리", "2감천문화마을"]);
  expect(screen.queryByText(GUIDE)).not.toBeInTheDocument();
  rerender(<Screen version={3} />); // 제자리로 돌아와도 다시 들리지 않는다
  expect(grip("감천문화마을")).toHaveAttribute("aria-pressed", "false");
  expect(calls()).toEqual([]);
});

test("보기만 하는 사람에게는 손잡이가 없다", () => {
  render(<Screen editable={false} />);
  expect(screen.queryByRole("button", { name: /옮기기/ })).not.toBeInTheDocument();
});
