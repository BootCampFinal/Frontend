import { EmptyRooms } from "./empty-rooms";

// 한계: 늘 빈 화면이다. API-07을 연결하면 목록이 비었을 때만 보여 준다.
export function RoomsPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-page px-6 py-10">
      <EmptyRooms />
    </main>
  );
}
