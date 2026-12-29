import { request, type Schemas } from "@/shared/api";

/** 회의실 이름만 온다. 로그인하지 않아도 된다. code는 주소에 있던 글자 그대로다. */
export const previewInvite = (code: string) => request<Schemas["InvitePreviewView"]>("GET", `/api/invites/${code}`);
/** 이미 일행이면 링크가 만료됐어도 성공한다. */
export const joinRoom = (code: string) => request<Schemas["JoinedRoomView"]>("POST", `/api/invites/${code}/join`);
