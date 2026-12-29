import { InviteScreen } from "./invite-screen";

export async function JoinRoomPage({ params }: PageProps<"/i/[code]">) {
  const { code } = await params;
  return <InviteScreen key={code} code={code} />;
}
