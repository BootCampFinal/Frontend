import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState, type ComponentProps } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { SHOW_ALL, type PlanFilter } from "@/entities/plan-item";
import { accept, calls, refuse, sentBody, server } from "@/shared/lib/fake-server";
import { loadKakaoMaps, type KakaoMaps } from "../api/load-kakao-maps";
import { JEJU, type Point } from "../model/map-focus";
import { RoomMap, type RoomMapHandle } from "./room-map";

vi.mock("../api/load-kakao-maps");

/** 카카오맵 대신 쓰는 가짜. 핀은 칸에 그대로 넣고, 어디에 맞췄는지는 shown에 모은다. */
const shown: Point[][] = [];
let level = 9;
let width = 676;
let resized = () => {};
type Listener = (event?: { latLng: { getLat: () => number; getLng: () => number } }) => void;
const listeners = new Set<{ type: string; listener: Listener }>();
const fire = (type: string, event?: Parameters<Listener>[0]) => listeners.forEach((each) => each.type === type && each.listener(event));
const panBy = vi.fn();
/** 지금 보이는 곳. 한 화면의 폭은 0.2도다. */
let center: Point = { latitude: 33, longitude: 126 };
const pan = (latitude: number, longitude: number) => {
  center = { latitude, longitude };
  fire("idle");
};

function fakeMaps() {
  listeners.clear();
  class LatLng {
    constructor(readonly latitude: number, readonly longitude: number) {}
    getLat = () => this.latitude;
    getLng = () => this.longitude;
  }
  class LatLngBounds {
    points: Point[] = [];
    extend = ({ latitude, longitude }: LatLng) => this.points.push({ latitude, longitude });
    getSouthWest = () => new LatLng(center.latitude - 0.1, center.longitude - 0.1);
    getNorthEast = () => new LatLng(center.latitude + 0.1, center.longitude + 0.1);
  }
  class Map {
    constructor(readonly box: HTMLElement) {}
    getCenter = () => new LatLng(center.latitude, center.longitude);
    setCenter = ({ latitude, longitude }: LatLng) => void (center = { latitude, longitude });
    getBounds = () => new LatLngBounds();
    relayout = vi.fn();
    getLevel = () => level;
    setLevel = (next: number) => {
      level = next;
      fire("zoom_changed");
    };
    panBy = panBy;
    getProjection = () => ({
      containerPointFromCoords: () => ({ x: 300, y: 400 }),
      coordsFromContainerPoint: ({ x, y }: { x: number; y: number }) => new LatLng(y, x),
    });
    setBounds = ({ points }: LatLngBounds) => {
      shown.push(points);
      center = points[0];
    };
  }
  class CustomOverlay {
    setZIndex = (zIndex: number) => (this.options.content.style.zIndex = `${zIndex}`);
    constructor(readonly options: { content: HTMLElement }) {}
    setPosition = ({ latitude, longitude }: LatLng) => (this.options.content.dataset.at = `${latitude} ${longitude}`);
    setMap = (map: Map | null) => (map ? map.box.append(this.options.content) : this.options.content.remove());
    setVisible = (visible: boolean) => {
      this.options.content.hidden = !visible;
    };
  }
  const event = {
    addListener: (_: Map, type: string, listener: Listener) => listeners.add({ type, listener }),
    removeListener: (_: Map, type: string, listener: Listener) =>
      listeners.forEach((each) => each.type === type && each.listener === listener && listeners.delete(each)),
  };
  class Spot {
    constructor(readonly x: number, readonly y: number) {}
  }
  return { LatLng, LatLngBounds, Point: Spot, Map, CustomOverlay, event } as unknown as KakaoMaps;
}

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
  shown.length = 0;
  panBy.mockReset();
  center = { latitude: 33, longitude: 126 };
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
const base: Props = { tags, places: [place(1), place(2), place(3)], planItems: [item(1, 1), item(2, 2)], day: 1, found: [], searching: false, roomId: 7, editable: true,
  dates: ["2027-01-22", "2027-01-23"], filter: SHOW_ALL, onFilter: vi.fn(), onChoose: vi.fn(), onEdit: vi.fn(), onMovePin: vi.fn(), onShowInList: vi.fn(), pinning: false, tagDialog: () => null, onPinned: vi.fn(), onStopPin: vi.fn(), onToast: vi.fn(), onChanged: vi.fn() };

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

const retry = () => userEvent.click(screen.getByRole("button", { name: /다시 시도/ }));

test("지도를 받지 못하면 알려 주고, 다시 시도하면 그사이 고른 날로 연다", async () => {
  vi.mocked(loadKakaoMaps).mockRejectedValue(new Error("막힘"));
  const { change } = await open();
  expect(screen.getByRole("alert")).toHaveTextContent("지도를 불러오지 못했어요");
  await retry();
  expect(screen.getByRole("alert")).toHaveTextContent("지도를 불러오지 못했어요"); // 또 막혔다

  change({ day: 2 });
  vi.mocked(loadKakaoMaps).mockResolvedValue(fakeMaps());
  await retry();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  expect(shown).toEqual([[spot(2)]]);
  expect(pins()).toHaveLength(3);
});

test("다시 불러오는 동안에는 버튼 대신 펴고 있다고 알린다", async () => {
  vi.mocked(loadKakaoMaps).mockRejectedValue(new Error("막힘"));
  await open();
  vi.mocked(loadKakaoMaps).mockReturnValue(new Promise(() => {}));
  await retry();
  expect(screen.getByRole("status")).toHaveTextContent("지도를 펴고 있어요");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("지도를 만들다 실패해도 알려 주고 다시 시도할 수 있다", async () => {
  const broken = { ...fakeMaps(), Map: class { constructor(box: HTMLElement) { box.append("그리다 만 지도"); throw new Error("고장"); } } };
  vi.mocked(loadKakaoMaps).mockResolvedValue(broken as unknown as KakaoMaps);
  await open();
  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(screen.queryByText("그리다 만 지도")).not.toBeInTheDocument();
  vi.mocked(loadKakaoMaps).mockResolvedValue(fakeMaps());
  await retry();
  expect(pins()).toHaveLength(3);
});

test("보기만 하는 사람에게는 고칠 수 있다고 하지 않는다", async () => {
  vi.mocked(loadKakaoMaps).mockRejectedValue(new Error("막힘"));
  await open({ editable: false });
  expect(screen.getByRole("alert")).toHaveTextContent("그대로 볼 수 있어요");
  expect(screen.queryByText(/고칠 수 있어요/)).not.toBeInTheDocument();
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

test("핀 카드에서 고치는 창을 열 수 있고, 보기만 하는 사람에게는 버튼이 없다", async () => {
  const onEdit = vi.fn();
  await openPage({ onEdit });
  await press(/^장소1, /);
  await press("고치기");
  expect(onEdit).toHaveBeenCalledExactlyOnceWith(base.places[0]);
  cleanup();
  await openPage({ editable: false });
  await press(/^장소1, /);
  expect(screen.queryByRole("button", { name: "고치기" })).not.toBeInTheDocument();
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

const tap = (latitude: number, longitude: number) =>
  act(async () => fire("click", { latLng: { getLat: () => latitude, getLng: () => longitude } }));
const placed = () => screen.queryByRole("img", { name: "찍은 핀" });
const nameField = () => screen.getByRole("textbox", { name: "장소 이름" });

/** 찍은 핀을 잡아 끈다. 가짜 지도에서 핀은 늘 (300, 400)에 있고, 자리 (x, y)의 좌표는 위도 y, 경도 x다. */
function grab() {
  const pin = placed()!.parentElement!;
  pin.setPointerCapture = vi.fn();
  const point = (type: string, clientX = 0, clientY = 0) => fireEvent(pin, new MouseEvent(type, { bubbles: true, clientX, clientY }));
  point("pointerdown", 10, 10);
  return point;
}

test("핀 찍기를 시작해야 지도를 눌러 찍을 수 있고, 그만두면 찍던 핀이 사라진다", async () => {
  const onStopPin = vi.fn();
  const { change } = await open({ onStopPin });
  await tap(33.1, 126.1);
  expect(placed()).not.toBeInTheDocument();

  const before = shown.length;
  change({ pinning: true });
  expect(screen.getByRole("status")).toHaveTextContent("지도를 눌러 핀을 찍고");
  expect(screen.queryByRole("group", { name: "태그로 골라 보기" })).not.toBeInTheDocument();
  await tap(33.1, 126.1);
  expect(placed()).toBeInTheDocument();
  await press("그만두기");
  expect(onStopPin).toHaveBeenCalledOnce();
  change({ pinning: false });
  expect(placed()).not.toBeInTheDocument();
  expect(shown).toHaveLength(before); // 보던 자리에 그대로 둔다
});

test("찍는 동안에는 다른 핀을 눌러도 카드가 뜨지 않는다", async () => {
  const onChoose = vi.fn();
  await open({ pinning: true, onChoose });
  await press(/^장소1,/);
  expect(onChoose).not.toHaveBeenCalled();
});

test("t30 이름이 없으면 보내지 않고 알리고, 적으면 찍은 자리로 담는다", async () => {
  const onPinned = vi.fn();
  const onChanged = vi.fn();
  await open({ pinning: true, onPinned, onChanged });
  await tap(33.1, 126.1);
  expect(nameField()).toHaveFocus();
  await userEvent.type(nameField(), "  ");
  await press("후보지에 넣기");
  expect(screen.getByText("장소 이름을 적어 주세요.")).toBeInTheDocument();
  expect(nameField()).toHaveFocus();
  expect(server).not.toHaveBeenCalled();

  await userEvent.type(nameField(), "숙소 앞 빵집 ");
  await tap(33.2, 126.2); // 다시 누르면 옮겨지고, 적은 것은 남는다
  accept({ id: 31, version: 2 });
  await press("후보지에 넣기");
  expect(calls()).toEqual(["POST /api/rooms/7/places"]);
  expect(sentBody()).toEqual({ type: "PIN", name: "숙소 앞 빵집", latitude: 33.2, longitude: 126.2, description: null });
  expect(onPinned).toHaveBeenCalledExactlyOnceWith("숙소 앞 빵집");
  expect(onChanged).toHaveBeenCalledOnce();
});

test("담지 못하면 적은 내용과 자리가 남고, 다시 누르면 그대로 보낸다", async () => {
  const onPinned = vi.fn();
  await open({ pinning: true, onPinned });
  await tap(33.1, 126.1);
  await userEvent.type(nameField(), "빵집");
  await userEvent.type(screen.getByRole("textbox", { name: "설명" }), "일찍 열어요");
  await press("음식점");
  await press("카페");
  refuse(500, "INTERNAL_ERROR");
  await press("후보지에 넣기");
  expect(screen.getByRole("alert")).toHaveTextContent("후보지에 넣지 못했어요");
  expect(onPinned).not.toHaveBeenCalled();
  accept({ id: 31, version: 2 });
  await press("후보지에 넣기");
  expect(sentBody()).toEqual({ type: "PIN", name: "빵집", latitude: 33.1, longitude: 126.1, description: "일찍 열어요", tagId: 3 });
  expect(onPinned).toHaveBeenCalledOnce();
});

test("보내는 중에는 두 번 눌러도 한 번만 보내고, 그사이 그만두면 담았다고 알리지 않는다", async () => {
  const onPinned = vi.fn();
  const { change } = await open({ pinning: true, onPinned });
  await tap(33.1, 126.1);
  const { promise, resolve } = Promise.withResolvers<Response>();
  server.mockReturnValueOnce(promise);
  await userEvent.type(nameField(), "빵집{Enter}{Enter}");
  expect(calls()).toHaveLength(1);
  change({ pinning: false });
  await act(async () => resolve(Response.json({ success: true, data: { id: 31, version: 2 }, error: null })));
  expect(onPinned).not.toHaveBeenCalled();
});

test("고른 태그를 다시 누르면 풀리고, 다른 사람이 지운 태그는 보내지 않는다", async () => {
  const { change } = await open({ pinning: true });
  await tap(33.1, 126.1);
  await press("카페");
  expect(screen.getByRole("button", { name: "카페", pressed: true })).toBeInTheDocument();
  await press("카페");
  expect(screen.getByRole("button", { name: "카페", pressed: false })).toBeInTheDocument();
  await press("카페");
  change({ tags: tags.slice(0, 2) });
  await userEvent.type(nameField(), "빵집");
  accept({ id: 31, version: 2 });
  await press("후보지에 넣기");
  expect(sentBody()).not.toHaveProperty("tagId");
});

test("핀을 끌면 놓은 자리로 옮기고, 지도 밖으로는 나가지 않는다", async () => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(800);
  await open({ pinning: true });
  await tap(33.1, 126.1);
  await userEvent.type(nameField(), "빵집");
  const point = grab();
  point("pointermove", 40, 60);
  expect(screen.getAllByRole("img", { name: "찍은 핀", hidden: true })).toHaveLength(2); // 원래 자리에 흐린 핀
  point("pointermove", 5000, 60);
  point("pointerup");
  expect(screen.getAllByRole("img", { name: "찍은 핀", hidden: true })).toHaveLength(1);
  accept({ id: 31, version: 2 });
  await press("후보지에 넣기");
  expect(sentBody()).toMatchObject({ latitude: 450, longitude: 676 });
});

test("끌다가 끊기면 원래 자리에 둔다", async () => {
  await open({ pinning: true });
  await tap(33.1, 126.1);
  await userEvent.type(nameField(), "빵집");
  const point = grab();
  point("pointermove", 40, 60);
  point("pointercancel");
  accept({ id: 31, version: 2 });
  await press("후보지에 넣기");
  expect(sentBody()).toMatchObject({ latitude: 33.1, longitude: 126.1 });
});

test("좁은 화면에서 알림이 붙어 창이 커지면 지도를 올려 핀이 가리지 않게 한다", async () => {
  let height = 300;
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(676);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(() => height);
  vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(() => 740 - height);
  await open({ pinning: true });
  await tap(33.1, 126.1);
  resized();
  expect(panBy).not.toHaveBeenCalled();
  height = 380;
  resized();
  expect(panBy).toHaveBeenCalledExactlyOnceWith(0, 60);
});

test("찍은 핀에서 새 태그를 만들면 그 태그로 넣고, 적던 이름은 그대로다", async () => {
  const { change } = await open({ pinning: true, tagDialog: ({ onPick }) => <button onClick={() => onPick(9)}>만들었다고 치기</button> });
  await tap(33.1, 126.1);
  await userEvent.type(nameField(), "빵집");
  await press("새 태그");
  await press("만들었다고 치기");
  expect(screen.queryByRole("button", { name: "만들었다고 치기" })).not.toBeInTheDocument();
  change({ tags: [...tags, { id: 9, name: "야경", code: "CUSTOM" }] });
  expect(screen.getByRole("button", { name: "야경", pressed: true })).toBeInTheDocument();
  accept({ id: 31, version: 2 });
  await press("후보지에 넣기");
  expect(sentBody()).toMatchObject({ name: "빵집", tagId: 9 });
});

/** 담은 곳의 핀을 끈다. 핀 끝은 늘 (300, 400)에 있다. */
function dragPin(name: RegExp, moves: [number, number][], end = "pointerup") {
  const pin = screen.getByRole("button", { name });
  pin.setPointerCapture = vi.fn();
  const point = (type: string, [clientX, clientY]: [number, number]) => fireEvent(pin, new MouseEvent(type, { bubbles: true, clientX, clientY }));
  point("pointerdown", [10, 10]);
  moves.forEach((to) => point("pointermove", to));
  return () => point(end, moves.at(-1)!);
}

test("누른 핀을 끌면 원래 자리에 흐린 핀이 남고, 놓은 자리의 위도와 경도를 넘긴다", async () => {
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(800);
  const onMovePin = vi.fn();
  await openPage({ onMovePin });
  await press(/^장소3/);
  expect(card("장소3")).toHaveTextContent("핀을 끌면 위치를 고칠 수 있어요.");
  const drop = dragPin(/^장소3/, [[40, 60]]);
  const ghosts = () => document.querySelectorAll("[data-pin='3'] [aria-hidden] [role=img]");
  expect(ghosts()).toHaveLength(1);
  expect(card("장소3")).toHaveClass("lg:opacity-0"); // 끄는 핀을 가리지 않는다
  expect(onMovePin).not.toHaveBeenCalled();
  drop();
  expect(onMovePin).toHaveBeenCalledExactlyOnceWith(base.places[2], { latitude: 450, longitude: 330 });
  expect(ghosts()).toHaveLength(0);
  expect(card("장소3")).not.toHaveClass("lg:opacity-0");
});

test("핀이 옮겨져도 핀을 떼지 않아 초점이 그대로다", async () => {
  const view = await open({ chosen: 3 });
  const pin = screen.getByRole("button", { name: /^장소3/ });
  pin.focus();
  view.change({ places: [place(1), place(2), { ...place(3), latitude: 33.9 }] });
  expect(pin).toHaveFocus();
  expect(pin.closest<HTMLElement>("[data-at]")!.dataset.at).toBe("33.9 126.5");
});

test.each<[string, Partial<Props>, [number, number][], string?]>([
  ["누르지 않은 핀", { chosen: 2 }, [[40, 60]]],
  ["보기만 하는 사람", { chosen: 3, editable: false }, [[40, 60]]],
  ["누르기만 했을 때", { chosen: 3 }, [[12, 11]]],
  ["끌다가 끊겼을 때", { chosen: 3 }, [[40, 60]], "pointercancel"],
])("핀이 움직이지 않는다: %s", async (_, changed, moves, end) => {
  const onMovePin = vi.fn();
  await open({ ...changed, onMovePin });
  dragPin(/^장소3/, moves, end)();
  expect(onMovePin).not.toHaveBeenCalled();
});

test("끄는 사이 다른 사람이 지웠다가 되돌려도 카드가 숨은 채로 남지 않는다", async () => {
  const view = await open({ chosen: 3 });
  dragPin(/^장소3/, [[40, 60]]);
  view.change({ places: [place(1), place(2)] });
  view.change({});
  expect(card("장소3")).not.toHaveClass("lg:opacity-0");
});

test("보기만 하는 사람의 핀 카드에는 끌 수 있다는 안내가 없다", async () => {
  await open({ chosen: 3, editable: false });
  expect(card("장소3")).not.toHaveTextContent("핀을 끌면");
});

const around = ({ latitude, longitude }: Point) => ({
  south: latitude - 0.1, west: longitude - 0.1, north: latitude + 0.1, east: longitude + 0.1,
});
const again = () => screen.queryByRole("button", { name: "이 지역에서 다시 찾기" });

test("보고 있는 지도에 결과가 있으면 그대로 두고, 하나도 없으면 결과가 있는 곳으로 옮긴다", async () => {
  const { change } = await open({ searching: true });
  change({ found: [result(1), result(8)] });
  expect(shown).toEqual([[spot(1)]]);
  change({ found: [result(8), result(9)] });
  expect(shown.at(-1)).toEqual([spot(8), spot(9)]);
});

test("적는 사이 지도가 저절로 옮겨져도 보던 곳에서 찾고, 거기 결과가 나오면 돌아온다", async () => {
  const clock = vi.spyOn(Date, "now").mockReturnValue(0);
  const ref = createRef<RoomMapHandle>();
  const { change } = await open({ ref, searching: true });
  change({ found: [result(8)] }); // 「커」
  expect(center).toEqual(spot(8));
  expect(ref.current!.searchArea()).toEqual(around(spot(1)));
  change({ found: [result(8), result(9)] }); // 「커피」. 저절로 옮긴 지도는 새 결과에 다시 맞춘다
  expect(shown.at(-1)).toEqual([spot(8), spot(9)]);
  change({ found: [result(1)] }); // 「커피숍」
  expect(center).toEqual(spot(1));

  change({ found: [result(8)] });
  clock.mockReturnValue(3_001); // 옮겨진 지도를 한참 보고 있었다
  expect(ref.current!.searchArea()).toEqual(around(spot(8)));
});

test("결과를 보다가 지도를 옮기면 버튼이 나오고, 누르면 옮긴 곳에서 다시 찾는다", async () => {
  const onSearchHere = vi.fn();
  const { change } = await open({ searching: true, onSearchHere, found: [result(1)] });
  expect(again()).not.toBeInTheDocument();
  act(() => pan(33.105, 126.505)); // 살짝 밀린 것
  expect(again()).not.toBeInTheDocument();
  act(() => pan(33.4, 126.8));
  await userEvent.click(again()!);
  expect(onSearchHere).toHaveBeenCalledExactlyOnceWith(around({ latitude: 33.4, longitude: 126.8 }));
  expect(again()).not.toBeInTheDocument();

  act(() => pan(33.1, 126.5));
  expect(again()).toBeInTheDocument();
  change({ onSearchHere: undefined }); // 지역이나 가게 이름을 적었다
  expect(again()).not.toBeInTheDocument();
});

test("검색어를 지우면 지도는 보던 자리에 있고, 찾기를 닫으면 고른 날로 돌아온다", async () => {
  const { change } = await open({ searching: true, found: [result(8)] });
  change({ searching: true, found: [] });
  expect(center).toEqual(spot(8));
  expect(pins()).toHaveLength(3);
  change({ searching: false, found: [] });
  expect(center).toEqual(spot(1));
});

test("좁은 화면에서 지도를 펴기 전이면 고른 날의 곳들을 기준으로 찾고, 결과가 와도 지도를 옮기지 않는다", async () => {
  width = 0;
  const ref = createRef<RoomMapHandle>();
  const { change } = await open({ ref, searching: true, planItems: [item(1, 1), item(2, 1)] });
  expect(ref.current!.searchArea()).toEqual({ south: 33.1, west: 126.5, north: 33.2, east: 126.5 });
  change({ found: [result(8)] });
  expect(shown).toEqual([]);
});
