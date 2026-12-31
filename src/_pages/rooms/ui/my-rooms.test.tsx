import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { accept, calls, refuse, server } from "@/shared/lib/fake-server";
import { MyRooms } from "./my-rooms";

const updatedAt = "2026-12-24T06:00:00Z";
const busan = { id: 7, name: "부산 2박", startDate: "2027-02-06", endDate: "2027-02-08", departure: "서울", destination: "부산", transport: "TRAIN", memberCount: 4, myRole: "OWNER", updatedAt };
const gangneung = { id: 3, name: "강릉 바다", startDate: null, endDate: null, departure: null, destination: "강릉", transport: null, memberCount: 1, myRole: "VIEWER", updatedAt };

beforeEach(() => {
  server.mockReset();
  vi.stubGlobal("fetch", server);
});

test("목록에 이름, 가는 길, 기간, 인원, 내 권한이 서버가 준 순서대로 보이고 누르면 그 회의실로 간다", async () => {
  accept({ items: [busan, gangneung] });
  render(<MyRooms />);
  expect(screen.getByRole("status")).toHaveTextContent("불러오는 중");
  const [create, first, second] = await screen.findAllByRole("link");
  expect(create).toHaveAccessibleName("새 회의실");
  expect(create).toHaveAttribute("href", "/rooms/new");
  expect(first).toHaveTextContent("부산 2박방장출발지 서울기차도착지 부산2027. 02. 06 – 02. 084명");
  expect(first).toHaveAttribute("href", "/rooms/7");
  expect(second).toHaveTextContent("강릉 바다뷰어출발지 미정도착지 강릉날짜 미정1명");
  expect(calls()).toEqual(["GET /api/rooms"]);
});

test("회의실이 없으면 큰 만들기 버튼이 보인다", async () => {
  accept({ items: [] });
  render(<MyRooms />);
  expect(await screen.findByRole("link", { name: "첫 회의실 만들기" })).toBeInTheDocument();
});

test("목록을 불러오지 못하면 다시 불러올 수 있다", async () => {
  refuse(500, "INTERNAL_ERROR");
  render(<MyRooms />);
  expect(await screen.findByRole("alert")).toHaveTextContent("회의실을 불러오지 못했어요");
  accept({ items: [busan] });
  await userEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
  expect(await screen.findByRole("link", { name: /부산 2박/ })).toBeInTheDocument();
});
