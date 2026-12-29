import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";
import { OnlineMembers } from "./online-members";

const member = (id: number, nickname: string, role: string) => ({ id, nickname, role, status: "ACTIVE" });
const members = [member(1, "영희", "OWNER"), member(2, "철수", "EDITOR"), member(3, "민수", "VIEWER")];

test("지금 접속한 사람만 닉네임, 권한과 함께 보인다", () => {
  render(<OnlineMembers members={members} myMemberId={1} onlineMemberIds={[3, 1]} />);
  expect(screen.getAllByRole("listitem").map((one) => one.title)).toEqual(["영희 · 방장", "민수 · 뷰어"]);
  expect(screen.getByText("영희, 방장")).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "지금 보는 사람" })).toHaveTextContent("2명 보는 중");
});

test("다른 사람이 나가도 남은 사람의 색은 그대로다", () => {
  const { rerender } = render(<OnlineMembers members={members} myMemberId={3} onlineMemberIds={[1, 2]} />);
  const color = screen.getByTitle(/철수/).style.backgroundColor;
  rerender(<OnlineMembers members={members} myMemberId={3} onlineMemberIds={[2]} />);
  expect(screen.getByTitle(/철수/).style.backgroundColor).toBe(color);
});

test("연결이 끊겨 접속한 사람을 몰라도 나는 보인다", () => {
  render(<OnlineMembers members={members} myMemberId={1} onlineMemberIds={[]} />);
  expect(screen.getAllByRole("listitem").map((one) => one.title)).toEqual(["영희 · 방장"]);
});
