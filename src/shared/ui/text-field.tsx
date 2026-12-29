import type { ComponentProps, ReactNode } from "react";

type Shell = {
  name: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  /** 안내 줄의 오른쪽. 글자 수를 보여 준다. */
  aside?: string;
};
type Props<Tag extends "input" | "textarea"> = Omit<ComponentProps<Tag>, "id" | "className" | "name"> & Shell;

const box =
  "w-full rounded-xl border border-line bg-white px-[15px] text-body outline-none placeholder:text-ink-faint focus:border-navy focus:ring-1 focus:ring-navy aria-invalid:border-2 aria-invalid:border-danger aria-invalid:focus:ring-danger";

export function TextField({ name, label, hint, error, aside, ...input }: Props<"input">) {
  return (
    <Field name={name} label={label} hint={hint} error={error} aside={aside}>
      <input {...link(name, hint, error)} className={`h-[50px] ${box}`} {...input} />
    </Field>
  );
}

/** 여러 줄을 적는 칸. */
export function TextArea({ name, label, hint, error, aside, ...textarea }: Props<"textarea">) {
  return (
    <Field name={name} label={label} hint={hint} error={error} aside={aside}>
      <textarea {...link(name, hint, error)} className={`resize-none py-[13px] ${box}`} {...textarea} />
    </Field>
  );
}

/** 입력 칸을 이름표, 안내와 잇는다. */
const link = (name: string, hint?: ReactNode, error?: string) => ({
  id: name,
  name,
  "aria-invalid": error !== undefined,
  "aria-describedby": (error ?? hint) ? `${name}-message` : undefined,
});

function Field({ name, label, hint, error, aside, children }: Shell & { children: ReactNode }) {
  const message = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="self-start text-label font-bold">
        {label}
      </label>
      {children}
      {(message || aside) && (
        <div className={`flex justify-between gap-3 text-caption ${error ? "text-danger" : "text-ink-soft"}`}>
          <p id={`${name}-message`}>{message}</p>
          {aside && <p className="shrink-0">{aside}</p>}
        </div>
      )}
    </div>
  );
}
