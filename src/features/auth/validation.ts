import { textLength } from "@/shared/textLength";

export type LoginValues = { email: string; password: string };
export type SignupValues = LoginValues & { passwordAgain: string; nickname: string };
export type Errors<Values> = Partial<Record<keyof Values, string>>;

export const MESSAGES = {
  email: "이메일 주소를 다시 확인해 주세요.",
  password: "8자 이상 적어 주세요.",
  nickname: "2자에서 10자까지 적어 주세요.",
};

const PASSWORD_MAX_BYTES = 72; // 서버의 암호화(BCrypt)가 받는 만큼. 영문과 숫자는 1바이트, 한글은 3바이트다

export function checkLogin({ email, password }: LoginValues): Errors<LoginValues> {
  const errors: Errors<LoginValues> = {};
  if (!email.trim()) errors.email = "이메일을 적어 주세요.";
  if (!password) errors.password = "비밀번호를 적어 주세요.";
  return errors;
}

/** 길이 규칙은 Docs의 F-AUTH-01과 API-01을 따른다. */
export function checkSignup(values: SignupValues): Errors<SignupValues> {
  const errors: Errors<SignupValues> = {};
  const email = values.email.trim();
  const nickname = values.nickname.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || textLength(email) > 255) errors.email = MESSAGES.email;
  if (textLength(values.password) < 8) errors.password = MESSAGES.password;
  else if (new TextEncoder().encode(values.password).length > PASSWORD_MAX_BYTES)
    errors.password = "너무 길어요. 영문과 숫자는 72자, 한글은 24자까지 돼요.";
  if (values.passwordAgain !== values.password) errors.passwordAgain = "위에 적은 비밀번호와 달라요.";
  if (textLength(nickname) < 2 || textLength(nickname) > 10) errors.nickname = MESSAGES.nickname;
  return errors;
}
