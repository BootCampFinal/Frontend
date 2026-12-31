"use client";

import { useRooms } from "@/entities/room";
import { MyNickname, TopMenu } from "@/widgets/top-menu";
import { Hero } from "./hero";
import { PhotoCredits } from "./photo-credits";
import { RecentRooms } from "./recent-rooms";
import { StartAnimation } from "./start-animation";

/** 홈. 첫 주소이고 로그인하지 않아도 열린다. 회의실을 불러오지 못해도 소개 글과 「회의실 만들기」는 그대로 쓸 수 있다. */
export function HomePage() {
  const { rooms, failed, loggedOut, retry } = useRooms();

  return (
    <StartAnimation>
      <div className="flex min-h-dvh flex-col bg-page">
        <TopMenu guest={loggedOut}>
          <MyNickname />
        </TopMenu>
        <main className="flex flex-col lg:flex-1">
          <Hero guest={loggedOut} />
          {!loggedOut && <RecentRooms rooms={rooms} failed={failed} onRetry={retry} />}
        </main>
        <PhotoCredits />
      </div>
    </StartAnimation>
  );
}
