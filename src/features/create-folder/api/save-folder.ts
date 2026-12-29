import { request, type Schemas } from "@/shared/api";

export const createFolder = (roomId: number, name: string) =>
  request<Schemas["AddedView"]>("POST", `/api/rooms/${roomId}/folders`, { name });
export const renameFolder = (roomId: number, folderId: number, name: string) =>
  request<Schemas["FolderRenamedView"]>("PATCH", `/api/rooms/${roomId}/folders/${folderId}`, { name });
