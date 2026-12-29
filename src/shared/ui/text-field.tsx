import type { ComponentProps, ReactNode } from "react";

type Shell = { name: string; label: string; hint?: string; error?: string };
type Props<Tag extends "input" | "textarea"> = Omit<ComponentProps<Tag>, "id" | "className" | "name"> & Shell;

const box =
  "w-full rounded-xl border border-line bg-white px-[15px] text-body outline-none placeholder:text-ink-faint focus:border-navy focus:ring-1 focus:ring-navy aria-invalid:border-2 aria-invalid:border-danger aria-invalid:focus:ring-danger";

export function TextField({ name, label, hint, error, ...input }: Props<"input">) {
  return (
    <Field name={name} label={label} hint={hint} error={error}>
      <input {...link(name, hint, error)} className={`h-[50px] ${box}`} {...input} />
    </Field>
  );
}

/** 여러 줄을 적는 칸. */
export function TextArea({ name, label, hint, error, ...textarea }: Props<"textarea">) {
  return (
    <Field name={name} label={label} hint={hint} error={error}>
      <textarea {...link(name, hint, error)} className={`resize-none py-[13px] ${box}`} {...textarea} />
    </Field>
  );
}

/** 입력 칸을 이름표, 안내와 잇는다. */
const link = (name: string, hint?: string, error?: string) => ({
  id: name,
  name,
  "aria-invalid": error !== undefined,
  "aria-describedby": (error ?? hint) && `${name}-message`,
});

function Field({ name, label, hint, error, children }: Shell & { children: ReactNode }) {
  const message = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="self-start text-label font-bold">
        {label}
      </label>
      {children}
      {message && (
        <p id={`${name}-message`} className={`text-caption ${error ? "text-danger" : "text-ink-soft"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
