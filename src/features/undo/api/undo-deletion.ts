import { request, type Schemas } from "@/shared/api";

export const undoDeletion = (roomId: number, undoId: number) =>
  request<Schemas["UndoneView"]>("POST", `/api/rooms/${roomId}/undos/${undoId}`);
