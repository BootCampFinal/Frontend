import type { ReactNode } from "react";
import { RoomDraft } from "@/features/create-room";
import { TopMenu } from "@/widgets/top-menu";
import { AccountMenu } from "./account-menu";
import { MyRooms } from "./my-rooms";

/** 내 회의실(S-02). 만들기 창(/rooms/new)이 위에 떠도 뒤에 그대로 보이도록 두 주소의 틀로 쓴다. */
export function RoomsPage({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-page">
      <TopMenu>
        <AccountMenu />
      </TopMenu>
      <main className="flex flex-1 flex-col">
        <MyRooms />
      </main>
      <RoomDraft>{children}</RoomDraft>
    </div>
  );
}
