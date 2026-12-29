/** 맡긴 일을 맡긴 차례대로 하나씩 한다. 앞의 일이 실패해도 다음 일을 한다. */
export function createQueue() {
  let last: Promise<unknown> = Promise.resolve();
  return <T>(job: () => Promise<T>): Promise<T> => {
    const result = last.then(job);
    last = result.catch(() => {});
    return result;
  };
}

export type Queue = ReturnType<typeof createQueue>;
