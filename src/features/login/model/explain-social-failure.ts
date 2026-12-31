/** 소셜 로그인에 실패하면 서버가 `/login` 주소의 `error`로 이유를 알린다 (API-04). */
export const explainSocialFailure = (error: string) =>
  error === "CONFLICT"
    ? ({ tone: "apricot", title: "이 이메일은 다른 방법으로 가입했어요", detail: "처음 가입한 방법으로 로그인해 주세요." } as const)
    : ({ tone: "danger", title: "로그인을 마치지 못했어요", detail: "중간에 닫혔거나 잠깐 문제가 있었어요. 다시 눌러 주세요." } as const);
