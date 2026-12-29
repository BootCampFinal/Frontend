import { PrimaryLink } from "@/shared/ui";
import { LookingPin } from "./looking-pin";

/** 회의실이 하나도 없을 때의 S-02. */
export function EmptyRooms() {
  return (
    <section className="flex flex-col items-center text-center">
      <LookingPin className="h-[252px] w-[263px] max-w-full" />
      <h1 className="mt-6 text-notice font-bold text-ink-strong">아직 회의실이 없어요</h1>
      <p className="mt-2 break-keep text-body text-ink-soft">회의실을 만들고 링크를 보내면 바로 함께 짤 수 있어요.</p>
      <PrimaryLink icon="plus" href="/rooms/new" scroll={false} className="mt-[26px] h-11">
        첫 회의실 만들기
      </PrimaryLink>
    </section>
  );
}
