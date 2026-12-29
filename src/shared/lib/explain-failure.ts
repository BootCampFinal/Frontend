import { ApiError } from "@/shared/api";

export type Failure = { fields?: { [name: string]: string | undefined }; message?: string };

/** 어느 화면에서나 같은 실패 문구. `message`가 아니라 `code`를 본다 (08 0.2). */
export function explainFailure(error: unknown): Failure {
  switch (error instanceof ApiError && error.code) {
    case "INVALID_INPUT":
      return { message: "적은 내용을 다시 확인해 주세요." };
    case "FORBIDDEN": // CSRF 토큰이 맞지 않음
      return { message: "화면을 새로 고친 뒤 다시 시도해 주세요." };
    case "NETWORK_ERROR":
      return { message: "서버에 연결하지 못했어요. 잠시 뒤에 다시 시도해 주세요." };
    default:
      return { message: "문제가 생겼어요. 잠시 뒤에 다시 시도해 주세요." };
  }
}
