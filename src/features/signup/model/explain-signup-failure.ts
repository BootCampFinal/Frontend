import { ApiError } from "@/shared/api";
import { explainFailure, type Failure } from "@/shared/lib";
import { MESSAGES } from "./check-signup";

/** 서버가 어느 칸을 거절했는지 알면 그 칸에 알린다. */
export function explainSignupFailure(error: unknown): Failure {
  if (error instanceof ApiError && error.code === "CONFLICT") return { fields: { email: "이미 가입한 이메일이에요." } };
  if (error instanceof ApiError && error.code === "INVALID_INPUT") {
    const known = Object.entries(MESSAGES).filter(([name]) => error.fieldErrors.some(({ field }) => field === name));
    if (known.length) return { fields: Object.fromEntries(known) };
  }
  return explainFailure(error);
}
