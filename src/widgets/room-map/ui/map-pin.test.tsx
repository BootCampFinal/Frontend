import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { MapPin } from "./map-pin";

const pin = { tagCode: "SIGHT", color: "#ff7766", text: "1", label: "해운대해수욕장, 명소, 1일차 1번째" } as const;
const candidate = { ...pin, color: "#8a93a1", text: null, label: "태종대, 명소, 후보지" };

const cancel = vi.fn();
const animate = vi.fn((...args: Parameters<Element["animate"]>) => ({ args, cancel }));

function allowMotion(isAllowed: boolean) {
  vi.stubGlobal("matchMedia", () => ({ matches: !isAllowed }));
}

beforeEach(() => {
  Object.assign(Element.prototype, { animate });
  allowMotion(true);
});

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, "animate");
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("담은 곳의 핀에는 번호가 보이고 이름과 날짜를 읽어 준다", () => {
  render(<MapPin pin={pin} />);
  expect(screen.getByRole("img", { name: "해운대해수욕장, 명소, 1일차 1번째" })).toHaveTextContent("1");
});

test("후보지 핀에는 번호가 없다", () => {
  render(<MapPin pin={candidate} />);
  expect(screen.getByRole("img", { name: "태종대, 명소, 후보지" })).toHaveTextContent("");
});

test("태그마다 그림이 다르고, 직접 만든 태그는 기타와 같다", () => {
  const drawing = (tagCode: "SIGHT" | "FOOD" | "CAFE" | "SHOP" | "ETC" | "CUSTOM") => {
    const { container, unmount } = render(<MapPin pin={{ ...pin, tagCode }} />);
    const html = container.innerHTML;
    unmount();
    return html;
  };
  const basic = (["SIGHT", "FOOD", "CAFE", "SHOP", "ETC"] as const).map(drawing);
  expect(new Set(basic).size).toBe(5);
  expect(drawing("CUSTOM")).toBe(drawing("ETC"));
});

test("보통 핀은 오르내리기만 하고, 새로 담은 핀은 떨어지며 반짝인다", () => {
  const { unmount } = render(<MapPin pin={pin} index={2} />);
  expect(animate).toHaveBeenCalledTimes(1);
  expect(animate.mock.calls[0][1]).toMatchObject({ duration: 1400, delay: -740, iterations: Infinity });
  unmount();
  expect(cancel).toHaveBeenCalledTimes(1);

  animate.mockClear();
  render(<MapPin pin={pin} isNew />);
  expect(animate).toHaveBeenCalledTimes(14); // 떨어지기, 오르내리기, 반짝이 12개
});

test("번호가 바뀌어도 새로 담은 핀이 다시 떨어지지 않는다", () => {
  const { rerender } = render(<MapPin pin={pin} isNew />);
  animate.mockClear();
  rerender(<MapPin pin={{ ...pin, text: "2" }} isNew />);
  expect(animate).not.toHaveBeenCalled();
});

test("「움직임 줄이기」를 켜면 움직이지 않는다", () => {
  allowMotion(false);
  render(<MapPin pin={pin} isNew />);
  expect(animate).not.toHaveBeenCalled();
});
