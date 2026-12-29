import { RoomScreen } from "./room-screen";

export async function RoomPage({ params }: PageProps<"/rooms/[roomId]">) {
  const { roomId } = await params;
  // 숫자가 아닌 주소는 서버가 INVALID_INPUT으로 거절하고, 안내 화면이 나온다
  return <RoomScreen key={roomId} roomId={Number(roomId)} />;
}
