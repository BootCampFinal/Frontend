import Image from "next/image";
import type { ReactNode } from "react";
import { RoomDraft } from "@/features/create-room";
import { AccountMenu } from "./account-menu";
import { MyRooms } from "./my-rooms";

/** 내 회의실(S-02). 만들기 창(/rooms/new)이 위에 떠도 뒤에 그대로 보이도록 두 주소의 틀로 쓴다. */
export function RoomsPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <header className="flex h-14 items-center justify-between border-b border-line bg-white px-5 sm:h-[77px] sm:pr-[46px] sm:pl-[44px]">
        <Image src="/images/logo.svg" alt="미정" width={91} height={34} />
        <AccountMenu />
      </header>
      <main className="flex flex-1 flex-col">
        <MyRooms />
      </main>
      <RoomDraft>{children}</RoomDraft>
    </div>
  );
}
