"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import type { Failure } from "./explain-failure";

export type Errors<Values> = Partial<Record<keyof Values, string>>;

/** 버튼을 처음 누른 뒤부터 오류를 보여 주고, 고치면 바로 지운다. 실패해도 적은 내용은 남는다. */
export function useForm<Values extends Record<string, string>>(
  empty: Values,
  check: (values: Values) => Errors<Values>,
  send: (values: Values) => Promise<void>,
  explain: (error: unknown) => Failure,
) {
  const [values, setValues] = useState(empty);
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<Failure>({});
  const errors: Errors<Values> = submitted ? check(values) : {};

  function field(name: keyof Values & string) {
    return {
      name,
      value: values[name],
      error: errors[name] ?? failure.fields?.[name],
      onChange: (event: ChangeEvent<HTMLInputElement>) => {
        setValues({ ...values, [name]: event.target.value });
        setFailure({ fields: { ...failure.fields, [name]: undefined } });
      },
    };
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const focusFirst = (wrong: Failure["fields"] = {}) => {
      const name = Object.keys(values).find((key) => wrong[key]);
      if (name) form.querySelector<HTMLInputElement>(`[name="${name}"]`)?.focus();
      return name !== undefined;
    };

    setSubmitted(true);
    if (focusFirst(check(values))) return;
    setSending(true);
    setFailure({});
    try {
      await send(values); // 성공하면 다른 화면으로 가므로 버튼은 잠근 채로 둔다
    } catch (error) {
      const reason = explain(error);
      setFailure(reason);
      setSending(false);
      focusFirst(reason.fields);
    }
  }

  return { values, field, submit, sending, message: failure.message };
}
