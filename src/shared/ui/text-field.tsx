import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "id" | "className" | "name"> & {
  name: string;
  label: string;
  hint?: string;
  error?: string;
};

export function TextField({ name, label, hint, error, ...input }: Props) {
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="self-start text-label font-bold">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={error !== undefined}
        aria-describedby={message && `${name}-message`}
        className="h-[50px] w-full rounded-xl border border-line px-[15px] text-body outline-none placeholder:text-ink-faint focus:border-navy focus:ring-1 focus:ring-navy aria-invalid:border-2 aria-invalid:border-danger aria-invalid:focus:ring-danger"
        {...input}
      />
      {message && (
        <p id={`${name}-message`} className={`text-caption ${error ? "text-danger" : "text-ink-soft"}`}>
          {message}
        </p>
      )}
    </div>
  );
}
