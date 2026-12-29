import { Animated, PinShape } from "@/shared/ui";

type Props = Parameters<typeof PinShape>[0] & Omit<Parameters<typeof Animated>[0], "as" | "children" | "className" | "style" | "transform"> & { tip: { x: number; y: number }; width: number };

/** 뾰족한 끝을 tip(부모 상자 기준)에 맞춰 세운 핀. 눌리고 도는 움직임은 핀 끝을 중심으로 한다. */
export function PinActor({ tip, width, frames, ms, delay, easing, loop, alternate, ...pin }: Props) {
  const height = (width * 305) / 244;
  return (
    <Animated
      {...{ frames, ms, delay, easing, loop, alternate }}
      className="pointer-events-none absolute"
      style={{ left: tip.x - width / 2, top: tip.y - (height * 293) / 305, width, height, transformOrigin: "50% 96%" }}
    >
      <svg viewBox="-122 -293 244 305" aria-hidden="true" className="size-full">
        <PinShape {...pin} />
      </svg>
    </Animated>
  );
}
