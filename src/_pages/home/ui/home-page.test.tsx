import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { answer, server, younghee } from "@/shared/lib/fake-server";
import { HomePage } from "./home-page";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const updatedAt = "2026-12-24T06:00:00Z";
const room = (id: number, name: string) => ({ id, name, startDate: null, endDate: null, myRole: "OWNER", updatedAt });
const rooms = [room(7, "부산 2박"), room(3, "강릉 바다"), room(5, "제주 한 바퀴")];

beforeEach(() => {
  sessionStorage.clear(); // jsdom은 그림을 그리지 못해 시작 애니메이션은 바로 끝난다
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

const open = (found: unknown) => {
  answer({ "GET /api/rooms": found, "GET /api/me": found === "AUTH_REQUIRED" ? found : younghee });
  render(<HomePage />);
};
const link = (name: string) => screen.getByRole("link", { name });
const myRooms = () => screen.queryByRole("heading", { name: "내 회의실" });
/** 소개 글과 「회의실 만들기」는 언제나 보인다. */
const introShown = () => {
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("목적지는 미정,옆자리는 확정.");
  expect(link("회의실 만들기")).toBeInTheDocument();
};

test("로그인하지 않았으면 회의실 묶음을 숨기고, 만들기를 누르면 로그인부터 하게 한다", async () => {
  open("AUTH_REQUIRED");
  expect(await screen.findByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
  introShown();
  expect(link("회의실 만들기")).toHaveAttribute("href", "/login?next=%2Frooms%2Fnew");
  expect(myRooms()).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  for (const name of ["내 회의실", "새 회의실", "내 정보"]) expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
});

test("회의실이 셋 이상이면 최근 두 개만 보이고, 「모두 보기」는 목록으로 간다", async () => {
  open({ items: rooms });
  const [first, second, ...rest] = within(await screen.findByRole("list")).getAllByRole("link");
  expect(first).toHaveTextContent("부산 2박");
  expect(first).toHaveAttribute("href", "/rooms/7");
  expect(second).toHaveTextContent("강릉 바다");
  expect(rest).toEqual([]);
  expect(link("모두 보기")).toHaveAttribute("href", "/rooms");
  introShown();
  expect(link("회의실 만들기")).toHaveAttribute("href", "/rooms/new");
  expect(await screen.findByRole("button", { name: /영희/ })).toBeInTheDocument();
});

test("회의실이 없으면 첫 회의실을 만들게 한다", async () => {
  open({ items: [] });
  expect(await screen.findByRole("link", { name: /첫 회의실 만들기/ })).toHaveAttribute("href", "/rooms/new");
  expect(myRooms()).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "모두 보기" })).not.toBeInTheDocument();
  introShown();
});

test("회의실을 불러오지 못해도 소개 글은 그대로이고, 다시 불러올 수 있다", async () => {
  open("INTERNAL_ERROR");
  expect(await screen.findByRole("alert")).toHaveTextContent("회의실을 불러오지 못했어요");
  introShown();
  expect(screen.queryByRole("link", { name: "모두 보기" })).not.toBeInTheDocument();
  answer({ "GET /api/rooms": { items: rooms } });
  await userEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
  expect(await screen.findByRole("link", { name: /부산 2박/ })).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("사진마다 만든 사람과 라이선스가 보인다", async () => {
  open("AUTH_REQUIRED");
  await screen.findByRole("link", { name: "로그인" });
  expect(screen.getByRole("contentinfo")).toHaveTextContent(
    "사진 진해 벚꽃길 Sam Ng (CC BY-SA 2.0) · 보성 녹차밭 lumoplank (CC0) · 내장산 우화정 Tung Thanh Dang (CC BY-SA 3.0) · 눈 온 경복궁 Korea.net (CC BY-SA 2.0)",
  );
  for (const name of ["진해 벚꽃길", "보성 녹차밭", "내장산 우화정", "눈 온 경복궁"])
    expect(screen.getByRole("img", { name })).toBeInTheDocument();
});

test("시작 애니메이션이 나오는 동안에도 회의실을 미리 불러오고, 건너뛰면 홈이 그대로 남는다", async () => {
  vi.stubGlobal("Path2D", class { lineTo() {} closePath() {} });
  const brush = new Proxy({}, { get: () => () => {}, set: () => true });
  vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(brush as never);
  open({ items: rooms });
  const cover = document.querySelector("[data-part=cover]");
  expect(cover).not.toHaveAttribute("hidden");
  expect(await screen.findByRole("link", { name: /부산 2박/ })).toBeInTheDocument();
  act(() => void fireEvent.keyDown(document.body, { key: "Enter" }));
  expect(cover).toHaveAttribute("hidden");
  introShown();
});
