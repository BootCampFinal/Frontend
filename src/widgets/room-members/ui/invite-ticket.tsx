import { Animated, INK } from "@/shared/ui";
import { useStage } from "../model/use-stage";
import { BurstAt } from "./burst";
import { PinActor } from "./pin-actor";

const STAMP = 2270;

/** 회의실을 만든 직후, 초대 창 위에서 티켓이 나오고 핀이 도장을 찍는다. (S-05) */
export function InviteTicket({ roomName, dates }: { roomName: string; dates: string }) {
  const stamped = useStage(STAMP) > 0;

  return (
    <div className="relative mx-auto h-[190px] w-[440px]">
      <div className="absolute inset-0 overflow-hidden">
        <Animated
          ms={1300}
          delay={200}
          easing="linear"
          className="absolute top-10 left-10 flex h-[120px] w-[320px] drop-shadow-[0_6px_10px_#1b1e2a26]"
          frames={[
            { transform: "translateY(-170px)" },
            { transform: "translateY(-110px)", offset: 0.3 },
            { transform: "translateY(-105px)", offset: 0.45 },
            { transform: "translateY(-45px)", offset: 0.7 },
            { transform: "translateY(-40px)", offset: 0.8 },
            { transform: "none" },
          ]}
        >
          <div className="flex min-w-0 grow flex-col justify-center rounded-l-[14px] border border-line bg-white px-5 text-left">
            <span className="text-caption font-bold text-ink-soft">미정 초대 티켓</span>
            <strong className="mt-1.5 truncate text-notice text-ink">{roomName}</strong>
            <span className="mt-1 text-caption text-ink-soft">{dates}</span>
          </div>
          <div
            className="w-16 rounded-r-[14px] border-l-2 border-dashed border-white"
            style={{ background: "repeating-linear-gradient(#b98363 0 3px, transparent 3px 6px) center / 60% 60% no-repeat, #ffead9" }}
          />
        </Animated>
      </div>

      <Animated
        ms={260}
        delay={STAMP}
        frames={[
          { transform: "scale(2.2) rotate(-30deg)", opacity: 0 },
          { transform: "scale(.9) rotate(-14deg)", opacity: 1 },
          { transform: "rotate(-14deg)", opacity: 1 },
        ]}
        className="absolute top-[76px] left-[242px] grid size-[84px] place-items-center rounded-full border-[5px] border-double bg-white/85 text-[22px] font-bold"
        style={{ borderColor: INK.coral, color: INK.coral, opacity: 0 }}
      >
        발권
      </Animated>
      {stamped && <BurstAt x={284} y={118} delay={120} radius={110} />}

      <PinActor
        tip={{ x: 400, y: 176 }}
        width={74}
        ms={900}
        delay={1600}
        face="wink"
        frames={[
          { opacity: 0, transform: "translate(70px, -90px) rotate(40deg)" },
          { opacity: 1, transform: "translate(60px, -90px) rotate(34deg)", offset: 0.05 },
          { opacity: 1, transform: "translate(-90px, -70px) rotate(-30deg) scaleX(-1)", offset: 0.55 },
          { opacity: 1, transform: "translate(-96px, 6px) scale(1.2, .75)", offset: 0.75 },
          { opacity: 1, transform: "none" },
        ]}
      />
    </div>
  );
}
