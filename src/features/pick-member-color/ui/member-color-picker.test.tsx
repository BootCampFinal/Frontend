import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test } from "vitest";
import { memberColor, useMemberColor, type MemberTheme } from "@/entities/room";
import { MemberColorPicker } from "./member-color-picker";

beforeEach(() => localStorage.clear());

const Face = () => <p style={useMemberColor()(0)}>얼굴</p>;
const face = () => screen.getByText("얼굴");
const choice = (name: string) => screen.getByRole("radio", { name });

test("처음에는 연한 색이고, 고르면 다른 곳의 얼굴 색도 바로 바뀐다", async () => {
  render(<><MemberColorPicker /><Face /></>);
  expect(choice("연한 색")).toBeChecked();
  expect(face()).toHaveStyle(memberColor(0, "soft"));
  await userEvent.click(choice("진한 색"));
  expect(choice("진한 색")).toBeChecked();
  expect(face()).toHaveStyle(memberColor(0, "strong"));
});

test("다시 열어도 고른 색이 남는다", async () => {
  const { unmount } = render(<MemberColorPicker />);
  await userEvent.click(choice("중간 색"));
  unmount();
  render(<MemberColorPicker />);
  expect(choice("중간 색")).toBeChecked();
});

test("저장된 값이 이상하면 연한 색을 쓴다", () => {
  localStorage.setItem("mijeong.member-color", "toString");
  render(<MemberColorPicker />);
  expect(choice("연한 색")).toBeChecked();
});

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test.each<MemberTheme>(["soft", "medium", "strong"])("%s: 여덟 명의 색이 모두 다르고 글자가 읽힌다", (theme) => {
  const faces = Array.from({ length: 8 }, (_, index) => memberColor(index, theme));
  expect(new Set(faces.map(({ backgroundColor }) => backgroundColor)).size).toBe(8);
  for (const { backgroundColor, color = "#252d71" } of faces) {
    const [dark, bright] = [light(backgroundColor), light(color)].sort((a, b) => a - b);
    expect((bright + 0.05) / (dark + 0.05)).toBeGreaterThan(4.5);
  }
});
