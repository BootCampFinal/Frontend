import { createQueue } from "./create-queue";

const PAUSE = 500; // 이만큼 멈추면 저장한다

/** 고친 칸. `savedAt`은 저장된 버전이고, 아직 저장하지 못했으면 없다. */
type Edit<Value> = { value: Value; savedAt?: number };
export type Edits<Values> = { [Name in keyof Values]?: Edit<Values[Name]> };

/** `failed`는 마지막 저장이 실패했다는 뜻이고, `stopped`는 더 저장하지 않는다는 뜻이다. */
export type AutoSaveState<Values> = { edits: Edits<Values>; failed: boolean; stopped: boolean };

type Options<Values> = {
  /** 저장할 수 없는 값이면 false. 고칠 때까지 저장하지 않고 들고 있는다. */
  canSave: (name: keyof Values, value: Values[keyof Values]) => boolean;
  /** 고친 칸만 받아 저장하고 새 버전을 돌려준다. */
  save: (changes: Partial<Values>) => Promise<number>;
  onChange: (state: AutoSaveState<Values>) => void;
};

/** 고치다가 잠깐 멈추면 고친 칸만 저장한다. 한 번에 하나씩 보내서 늦게 간 옛 글이 새 글을 덮지 않는다 (F-SYNC-03). */
export function autoSave<Values extends object>({ canSave, save, onChange }: Options<Values>) {
  let state: AutoSaveState<Values> = { edits: {}, failed: false, stopped: false };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const inOrder = createQueue();

  function update(changed: Partial<AutoSaveState<Values>>) {
    state = { ...state, ...changed };
    onChange(state);
  }

  async function send() {
    const names = unsavedNames(state).filter((name) => canSave(name, state.edits[name]!.value));
    if (names.length === 0) return;
    const sent: Partial<Values> = {};
    for (const name of names) sent[name] = state.edits[name]!.value;
    try {
      const savedAt = await save(sent);
      const edits = { ...state.edits };
      // 보내는 사이에 또 고친 칸은 아직 저장하지 못한 것이다
      for (const name of names) if (edits[name]!.value === sent[name]) edits[name] = { ...edits[name]!, savedAt };
      update({ edits, failed: false });
    } catch {
      update({ failed: true });
    }
  }

  /** 기다리지 않고 지금 저장한다. 다 저장했으면 true다. */
  async function flush() {
    clearTimeout(timer);
    await inOrder(send);
    return unsavedNames(state).length === 0;
  }

  return {
    flush,
    change<Name extends keyof Values>(name: Name, value: Values[Name]) {
      update({ edits: { ...state.edits, [name]: { value } } });
      clearTimeout(timer);
      timer = setTimeout(flush, PAUSE);
    },
    retry() {
      update({ failed: false });
      return flush();
    },
    /** 저장하지 못한 것을 버린다. 그 뒤로는 저장하지 않는다. */
    stop() {
      clearTimeout(timer);
      update({ stopped: true });
    },
  };
}

export const unsavedNames = <Values extends object>({ edits, stopped }: AutoSaveState<Values>) =>
  stopped ? [] : (Object.keys(edits) as (keyof Values)[]).filter((name) => edits[name]!.savedAt === undefined);
