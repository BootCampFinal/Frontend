import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState, type ComponentProps } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SHOW_ALL, type PlanFilter } from "@/entities/plan-item";
import { loadKakaoMaps, type KakaoMaps } from "../api/load-kakao-maps";
import { JEJU, type Point } from "../model/map-focus";
import { RoomMap } from "./room-map";

vi.mock("../api/load-kakao-maps");

/** 카카오맵 대신 쓰는 가짜. 핀은 칸에 그대로 넣고, 어디에 맞췄는지는 shown에 모은다. */
const shown: Point[][] = [];
let level = 9;
let width = 676;
let resized = () => {};
const listeners = new Set<{ type: string; listener: () => void }>();
const fire = (type: string) => listeners.forEach((each) => each.type === type && each.listener());
const panBy = vi.fn();

function fakeMaps() {
  listeners.clear();
  class LatLng {
    constructor(readonly latitude: number, readonly longitude: number) {}
  }
  class LatLngBounds {
    points: Point[] = [];
    extend = ({ latitude, longitude }: LatLng) => this.points.push({ latitude, longitude });
  }
  class Map {
    constructor(readonly box: HTMLElement) {}
    getCenter = () => new LatLng(33, 126);
    setCenter = vi.fn();
    relayout = vi.fn();
    getLevel = () => level;
    setLevel = (next: number) => {
      level = next;
      fire("zoom_changed");
    };
    panBy = panBy;
    getProjection = () => ({ containerPointFromCoords: () => ({ x: 300, y: 400 }) });
    setBounds = ({ points }: LatLngBounds) => shown.push(points);
  }
  class CustomOverlay {
    setZIndex = (zIndex: number) => (this.options.content.style.zIndex = `${zIndex}`);
    constructor(readonly options: { content: HTMLElement }) {}
    setMap = (map: Map | null) => (map ? map.box.append(this.options.content) : this.options.content.remove());
    setVisible = (visible: boolean) => {
      this.options.content.hidden = !visible;
    };
  }
  const event = {
    addListener: (_: Map, type: string, listener: () => void) => listeners.add({ type, listener }),
    removeListener: (_: Map, type: string, listener: () => void) =>
      listeners.forEach((each) => each.type === type && each.listener === listener && listeners.delete(each)),
  };
  return { LatLng, LatLngBounds, Map, CustomOverlay, event } as unknown as KakaoMaps;
}

beforeEach(() => {
  shown.length = 0;
  panBy.mockReset();
  level = 9;
  width = 676;
  vi.mocked(loadKakaoMaps).mockResolvedValue(fakeMaps());
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => width);
  vi.stubGlobal("matchMedia", () => ({ matches: true })); // 움직임은 map-pin.test.tsx에서 본다
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(listener: () => void) {
        resized = listener;
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const tags = [{ id: 1, name: "명소", code: "SIGHT" }, { id: 2, name: "음식점", code: "FOOD" }, { id: 3, name: "카페", code: "CAFE" }];
const spot = (id: number) => ({ latitude: 33 + id / 10, longitude: 126.5 });
const place = (id: number, tagId = 1) => ({
  id, tagId, name: `장소${id}`, publicPlaceId: id + 100, folderId: 11, address: `주소${id}`, description: `설명${id}`,
  source: "TOUR_API", createdByNickname: "영희", ...spot(id),
});
const item = (placeId: number, dayNumber: number) => ({
  id: placeId * 10 + dayNumber, placeId, dayNumber, position: placeId, startTime: null, memo: null, createdByNickname: "영희",
});
const result = (id: number) => ({ publicPlaceId: id + 100, name: `장소${id}`, address: null, alreadyAdded: false, ...spot(id) });

type Props = ComponentProps<typeof RoomMap>;
const base: Props = { tags, places: [place(1), place(2), place(3)], planItems: [item(1, 1), item(2, 2)], day: 1, found: [], roomId: 7, editable: true,
  dates: ["2027-01-22", "2027-01-23"], filter: SHOW_ALL, onFilter: vi.fn(), onChoose: vi.fn(), onShowInList: vi.fn(), onToast: vi.fn(), onChanged: vi.fn() };

async function open(changed: Partial<Props> = {}) {
  const view = render(<RoomMap {...base} {...changed} />);
  await act(async () => {});
  return { ...view, change: (next: Partial<Props>) => view.rerender(<RoomMap {...base} {...changed} {...next} />) };
}
const pinElements = () => [...document.querySelectorAll<HTMLElement>("[aria-label^='장소']")].filter((pin) => pin.matches("button, [role=img]") && !pin.closest("[hidden]"));
const pins = () => pinElements().map((pin) => pin.getAttribute("aria-label"));

/** 고른 조건과 누른 핀을 화면처럼 기억한다. */
function Page(changed: Partial<Props>) {
  const [filter, setFilter] = useState<PlanFilter>(SHOW_ALL);
  const [chosen, setChosen] = useState<number>();
  return <RoomMap {...base} {...changed} filter={filter} onFilter={setFilter} chosen={chosen} onChoose={setChosen} />;
}
async function openPage(changed: Partial<Props> = {}) {
  render(<Page {...changed} />);
  await act(async () => {});
}
const press = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));
const card = (name: string) => screen.queryByRole("region", { name: `${name} 정보` });

test("모든 날의 핀이 보이고, 지도는 고른 날에 맞춘다", async () => {
  const { change } = await open();
  expect(pins()).toEqual(["장소1, 명소, 1일차 1번째", "장소2, 명소, 2일차 1번째", "장소3, 명소, 후보지"]);
  expect(shown).toEqual([[spot(1)]]);
  change({ day: 2 });
  expect(shown.at(-1)).toEqual([spot(2)]);
});

test("담은 곳이 없으면 제주도가 보인다", async () => {
  await open({ places: [], planItems: [] });
  expect(shown).toEqual([JEJU]);
});

test("다른 사람이 담거나 순서를 바꾸면 핀만 바뀌고 보던 자리는 그대로다", async () => {
  const { change } = await open();
  change({ places: [...base.places, place(4)], planItems: [item(2, 1), item(3, 1)] });
  expect(pins()).toEqual(["장소1, 명소, 후보지", "장소2, 명소, 1일차 1번째", "장소3, 명소, 1일차 2번째", "장소4, 명소, 후보지"]);
  expect(shown).toHaveLength(1);
});

test("검색 결과만 보이다가, 담으면 후보지 핀으로 바뀌고, 검색을 닫으면 모두 돌아온다", async () => {
  const found = [result(3), result(5)];
  const { change } = await open({ found });
  expect(pins()).toEqual(["장소3, 명소, 후보지", "장소5, 검색 결과"]);
  expect(shown).toEqual([[spot(3), spot(5)]]);

  const places = [...base.places, place(5)];
  change({ places });
  expect(pins()).toEqual(["장소3, 명소, 후보지", "장소5, 명소, 후보지"]);
  expect(shown).toHaveLength(1);

  change({ places, found: [] });
  expect(pins()).toHaveLength(4);
  expect(shown.at(-1)).toEqual([spot(1)]);
});

test("좁은 화면에서 지도가 숨어 있으면 보일 때 자리를 맞춘다", async () => {
  width = 0;
  const { change } = await open();
  change({ day: 2 });
  expect(shown).toEqual([]);
  width = 375;
  resized();
  resized();
  expect(shown).toEqual([[spot(2)]]);
});

test("버튼으로 지도를 키우고 줄이며, 끝까지 가면 멈춘다", async () => {
  await open();
  const near = screen.getByRole("button", { name: "지도 크게" });
  const far = screen.getByRole("button", { name: "지도 작게" });
  await userEvent.click(far);
  expect(level).toBe(10);
  for (let i = 0; i < 12; i++) await userEvent.click(near);
  expect(level).toBe(1);
  expect(near).toHaveAttribute("aria-disabled", "true");
  expect(far).toHaveAttribute("aria-disabled", "false");
});

test("한 곳만 있어도 너무 가까이 가지 않는다", async () => {
  level = 1;
  await open();
  expect(level).toBe(5);
});

test("지도를 받지 못하면 알려 준다", async () => {
  vi.mocked(loadKakaoMaps).mockRejectedValue(new Error("막힘"));
  await open();
  expect(screen.getByText("지도를 불러오지 못했어요")).toBeInTheDocument();
});

test("날짜를 고르면 그날의 핀만 보이고 지도도 거기로 간다. 전체를 누르면 모두 돌아온다", async () => {
  await openPage();
  await press("2일차");
  expect(pins()).toEqual(["장소2, 명소, 2일차 1번째"]);
  expect(shown.at(-1)).toEqual([spot(2)]);
  await press("후보지");
  expect(pins()).toEqual(["장소3, 명소, 후보지"]);
  await press("전체");
  expect(pins()).toHaveLength(3);
  expect(shown.at(-1)).toEqual([spot(1), spot(2), spot(3)]);
});

test("태그는 쓰는 것만 보이고, 날짜와 함께 고르고, 한 번 더 누르면 풀린다", async () => {
  await openPage({ places: [place(1), place(2, 2), place(3, 2)] });
  const row = within(screen.getByRole("group", { name: "태그로 골라 보기" }));
  expect(row.getAllByRole("button").map((tag) => tag.textContent)).toEqual(["명소", "음식점"]);
  await press("음식점");
  expect(pins()).toHaveLength(2);
  await press("2일차");
  expect(pins()).toEqual(["장소2, 음식점, 2일차 1번째"]);
  const moved = shown.length;
  await press("1일차"); // 맞는 곳이 없으면 지도는 그대로 둔다
  expect(pins()).toEqual([]);
  expect(shown).toHaveLength(moved);
  await press("음식점");
  expect(pins()).toEqual(["장소1, 명소, 1일차 1번째"]);
});

test("핀을 누르면 이름과 주소, 설명, 담은 날이 나오고, 닫으면 초점이 핀으로 돌아간다", async () => {
  const onShowInList = vi.fn();
  await openPage({ planItems: [item(1, 1), item(1, 2), item(2, 2)], onShowInList });
  await press(/^장소1, /);
  const info = within(card("장소1")!);
  for (const text of ["주소1", "설명1", "1일차 · 1번째", "2일차 · 1번째"]) expect(info.getByText(text)).toBeInTheDocument();
  expect(card("장소1")).toHaveFocus();
  await userEvent.click(info.getByRole("button", { name: "일정에서 보기" }));
  expect(onShowInList).toHaveBeenCalledTimes(1);
  await press("닫기");
  expect(card("장소1")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^장소1, / })).toHaveFocus();
});

test("시작 시각은 하루에만 담은 곳에 보인다", async () => {
  const at = (placeId: number, day: number, startTime: string) => ({ ...item(placeId, day), startTime });
  await openPage({ planItems: [at(1, 1, "17:30"), at(2, 1, "09:00"), at(2, 2, "10:00"), item(3, 2)] });
  await press(/^장소1, /);
  expect(within(card("장소1")!).getByText("17:30")).toBeInTheDocument();
  await press(/^장소2, /);
  expect(card("장소2")).not.toHaveTextContent(/\d\d:\d\d/);
  await press(/^장소3, /);
  expect(card("장소3")).not.toHaveTextContent(/\d\d:\d\d/);
});

test("Esc나 지도의 빈 곳을 누르면 카드가 닫히고, 다른 핀을 누르면 바뀐다", async () => {
  await openPage();
  await press(/^장소1, /);
  await press(/^장소2, /);
  expect(card("장소1")).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");
  expect(card("장소2")).not.toBeInTheDocument();
  await press(/^장소2, /);
  act(() => fire("click"));
  expect(card("장소2")).not.toBeInTheDocument();
});

test("후보지의 핀에서는 날짜에 담을 수 있다", async () => {
  await openPage();
  await press(/^장소3, /);
  expect(within(card("장소3")!).getByText("후보지")).toBeInTheDocument();
  await press("날짜에 담기");
  expect(screen.getByRole("dialog")).toHaveTextContent("어느 날에 담을까요?");
});

test("보기만 하는 사람은 후보지에서 보기만 할 수 있다", async () => {
  await openPage({ editable: false });
  await press(/^장소3, /);
  expect(screen.queryByRole("button", { name: "날짜에 담기" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "후보지에서 보기" })).toBeInTheDocument();
});

test("누른 곳이 지워지면 카드도 닫힌다", async () => {
  const { change } = await open({ chosen: 2 });
  expect(card("장소2")).toBeInTheDocument();
  change({ places: [place(1), place(3)] });
  expect(card("장소2")).not.toBeInTheDocument();
});
