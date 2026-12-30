import { request, type Schemas } from "@/shared/api";

export const createTag = (roomId: number, name: string) =>
  request<Schemas["AddedView"]>("POST", `/api/rooms/${roomId}/tags`, { name });
export const deleteTag = (roomId: number, tagId: number) =>
  request<Schemas["TagRemovedView"]>("DELETE", `/api/rooms/${roomId}/tags/${tagId}`);
