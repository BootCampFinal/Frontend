import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { loadKakaoMaps, type KakaoMaps } from "../api/load-kakao-maps";
import { JEJU, type Point } from "../model/map-focus";
import { RoomMap } from "./room-map";

vi.mock("../api/load-kakao-maps");

/** 카카오맵 대신 쓰는 가짜. 핀은 칸에 그대로 넣고, 어디에 맞췄는지는 shown에 모은다. */
const shown: Point[][] = [];
let level = 9;
let width = 676;
let resized = () => {};

function fakeMaps() {
  let zoomed = () => {};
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
      zoomed();
    };
    setBounds = ({ points }: LatLngBounds) => shown.push(points);
  }
  class CustomOverlay {
    constructor(readonly options: { content: HTMLElement }) {}
    setMap = (map: Map | null) => (map ? map.box.append(this.options.content) : this.options.content.remove());
    setVisible = (visible: boolean) => {
      this.options.content.hidden = !visible;
    };
  }
  const event = { addListener: (_: Map, __: string, listener: () => void) => (zoomed = listener) };
  return { LatLng, LatLngBounds, Map, CustomOverlay, event } as unknown as KakaoMaps;
}

beforeEach(() => {
  shown.length = 0;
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

const tags = [{ id: 1, name: "명소", code: "SIGHT" }];
const spot = (id: number) => ({ latitude: 33 + id / 10, longitude: 126.5 });
const place = (id: number) => ({ id, tagId: 1, name: `장소${id}`, publicPlaceId: id + 100, ...spot(id) });
const item = (placeId: number, dayNumber: number) => ({ id: placeId, placeId, dayNumber, position: placeId });
const result = (id: number) => ({ publicPlaceId: id + 100, name: `장소${id}`, address: null, alreadyAdded: false, ...spot(id) });

type Props = ComponentProps<typeof RoomMap>;
const base: Props = { tags, places: [place(1), place(2), place(3)], planItems: [item(1, 1), item(2, 2)], day: 1, found: [] };

async function open(changed: Partial<Props> = {}) {
  const view = render(<RoomMap {...base} {...changed} />);
  await act(async () => {});
  return { ...view, change: (next: Partial<Props>) => view.rerender(<RoomMap {...base} {...changed} {...next} />) };
}
const pins = () => screen.queryAllByRole("img").map((pin) => pin.getAttribute("aria-label"));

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
