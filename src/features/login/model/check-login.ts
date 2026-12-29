import type { Errors } from "@/shared/lib";

type LoginValues = { email: string; password: string };

export function checkLogin({ email, password }: LoginValues): Errors<LoginValues> {
  const errors: Errors<LoginValues> = {};
  if (!email.trim()) errors.email = "이메일을 적어 주세요.";
  if (!password) errors.password = "비밀번호를 적어 주세요.";
  return errors;
}
