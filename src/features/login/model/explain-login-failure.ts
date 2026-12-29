import { ApiError } from "@/shared/api";
import { explainFailure, type Failure } from "@/shared/lib";

/** 이메일과 비밀번호 가운데 무엇이 틀렸는지 밝히지 않는다 (T-06). */
export const explainLoginFailure = (error: unknown): Failure =>
  error instanceof ApiError && error.code === "LOGIN_FAILED"
    ? { message: "이메일이나 비밀번호가 맞지 않아요." }
    : explainFailure(error);
