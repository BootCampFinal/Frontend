import { request, type Schemas } from "@/shared/api";

export const deleteFolder = (roomId: number, folderId: number) =>
  request<Schemas["RemovedView"]>("DELETE", `/api/rooms/${roomId}/folders/${folderId}`);
