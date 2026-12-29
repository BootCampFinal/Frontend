"use client";

import { useEffect, useState } from "react";
import { autoSave, unsavedNames, type AutoSaveState } from "./auto-save";

/** idle: 아직 고치지 않음. failed: 저장할 수 없는 값이 있을 때도 이것이다. */
export type SaveStatus = "idle" | "saving" | "saved" | "failed";

type Options<Values> = {
  /** 서버에 저장된 값과 그 버전. 새로 받을 때마다 그대로 넣는다. */
  saved: Values;
  version: number;
} & Pick<Parameters<typeof autoSave<Values & object>>[0], "canSave" | "save">;

/**
 * 저장 버튼 없이 저장하는 칸들. `canSave`와 `save`는 처음 것을 계속 쓰므로, 다른 것을 고칠 때는 `key`를 바꿔 새로 그린다.
 * 다른 사람이 고친 값은 바로 보여 주지만, 내가 입력 중이거나 아직 저장하지 못한 칸은 그대로 둔다.
 */
export function useAutoSave<Values extends object>({ saved, version, canSave, save }: Options<Values>) {
  const [state, setState] = useState<AutoSaveState<Values>>({ edits: {}, failed: false, stopped: false });
  const [keeper] = useState(() => autoSave<Values>({ canSave, save, onChange: setState }));
  const [typing, setTyping] = useState<{ name: keyof Values; value: Values[keyof Values] }>();
  const { edits, failed } = state;

  const values = { ...saved };
  for (const name of Object.keys(edits) as (keyof Values)[]) {
    const { value, savedAt } = edits[name]!;
    // 저장한 것이 새로 받은 값에 들어올 때까지는 내가 고친 값을 보여 준다
    if (savedAt === undefined || savedAt > version) values[name] = value;
  }
  if (typing) values[typing.name] = typing.value as Values[typeof typing.name];

  const unsaved = unsavedNames(state);
  const status: SaveStatus =
    unsaved.length === 0
      ? Object.keys(edits).length === 0 ? "idle" : "saved"
      : failed || unsaved.some((name) => !canSave(name, edits[name]!.value)) ? "failed" : "saving";

  // 브라우저가 정해 둔 안내를 띄운다. 글은 바꿀 수 없다
  const hasUnsaved = unsaved.length > 0;
  useEffect(() => {
    if (!hasUnsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasUnsaved]);

  // 뒤로 가기처럼 갑자기 화면을 떠나도 적던 것을 저장한다
  useEffect(() => () => void keeper.flush(), [keeper]);

  function change<Name extends keyof Values>(name: Name, value: Values[Name]) {
    if (typing?.name === name) setTyping({ name, value });
    keeper.change(name, value);
  }

  /** 글을 입력하는 칸에 넣는다. */
  const typingIn = (name: keyof Values) => ({
    onFocus: () => setTyping({ name, value: values[name] }),
    onBlur: () => {
      setTyping(undefined);
      keeper.flush();
    },
  });

  return {
    values,
    edits,
    status,
    /** 보냈는데 저장하지 못했다. */
    failed: failed && hasUnsaved,
    change,
    typingIn,
    flush: keeper.flush,
    retry: keeper.retry,
    stop: keeper.stop,
  };
}
