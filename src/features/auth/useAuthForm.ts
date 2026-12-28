import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Errors } from "./validation";

/** 버튼을 처음 누른 뒤부터 오류를 보여 주고, 고치면 바로 지운다. */
export function useAuthForm<Values extends Record<string, string>>(
  empty: Values,
  check: (values: Values) => Errors<Values>,
) {
  const [values, setValues] = useState(empty);
  const [submitted, setSubmitted] = useState(false);
  const [passed, setPassed] = useState(false);
  const errors: Errors<Values> = submitted ? check(values) : {};

  function field(name: keyof Values & string) {
    return {
      name,
      value: values[name],
      error: errors[name],
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setValues({ ...values, [name]: event.target.value });
        setPassed(false);
      },
    };
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = check(values);
    const firstWrong = Object.keys(values).find((name) => found[name]);
    setSubmitted(true);
    // 한계: 서버를 아직 부르지 않는다. 이슈 4번의 서버 호출 함수가 생기면 여기서 API-01, API-02를 부른다.
    setPassed(!firstWrong);
    if (firstWrong) event.currentTarget.querySelector<HTMLInputElement>(`[name="${firstWrong}"]`)?.focus();
  }

  return { values, field, submit, passed };
}
