import { fetchMe } from "@/entities/user";
import { ApiError } from "@/shared/api";
import { joinRoom, previewInvite } from "../api/join-room";

export type Entered =
  | { kind: "joined"; roomId: number }
  | { kind: "invited"; roomName: string }
  | { kind: "expired"; loggedOut: boolean }
  | { kind: "missing" | "full" | "failed" };

/** 초대를 확인하고, 로그인했으면 묻지 않고 바로 들어간다. 실패도 결과로 돌려준다. */
export async function enterInvite(code: string): Promise<Entered> {
  const [me, preview] = await Promise.allSettled([fetchMe(), previewInvite(code)]);
  const loggedOut = me.status === "rejected" && codeOf(me.reason) === "AUTH_REQUIRED";
  if (preview.status === "rejected") return refusal(preview.reason, loggedOut);

  const invited: Entered = { kind: "invited", roomName: preview.value.roomName };
  if (loggedOut) return invited;
  try {
    return { kind: "joined", roomId: (await joinRoom(code)).roomId };
  } catch (error) {
    return codeOf(error) === "AUTH_REQUIRED" ? invited : refusal(error, false);
  }
}

const codeOf = (error: unknown) => (error instanceof ApiError ? error.code : "");

function refusal(error: unknown, loggedOut: boolean): Entered {
  switch (codeOf(error)) {
    case "INVITE_EXPIRED":
      return { kind: "expired", loggedOut };
    case "NOT_FOUND":
      return { kind: "missing" };
    case "ROOM_FULL":
      return { kind: "full" };
    default:
      return { kind: "failed" };
  }
}
