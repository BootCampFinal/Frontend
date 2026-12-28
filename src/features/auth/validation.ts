export type LoginValues = { email: string; password: string };
export type SignupValues = LoginValues & { passwordAgain: string; nickname: string };
export type Errors<Values> = Partial<Record<keyof Values, string>>;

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
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 255) errors.email = "이메일 주소를 다시 확인해 주세요.";
  if (values.password.length < 8) errors.password = "8자 이상 적어 주세요.";
  if (values.passwordAgain !== values.password) errors.passwordAgain = "위에 적은 비밀번호와 달라요.";
  if (nickname.length < 2 || nickname.length > 10) errors.nickname = "2자에서 10자까지 적어 주세요.";
  return errors;
}
