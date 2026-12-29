import type { RoomState } from "../api/fetch-room-state";

/** 수정 버튼을 보일지 정하는 기준. 방장과 편집자만 고친다. 버튼을 숨겨도 권한은 서버가 확인한다. */
export const canEdit = ({ members, myMemberId }: Pick<RoomState, "members" | "myMemberId">) =>
  members.some(({ id, role }) => id === myMemberId && (role === "OWNER" || role === "EDITOR"));
