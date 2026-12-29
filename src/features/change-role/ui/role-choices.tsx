import type { LinkRole } from "@/entities/room";
import { ROLE_NAMES } from "@/entities/room";

const CHOICES: { role: LinkRole; detail: string }[] = [
  { role: "EDITOR", detail: "장소와 일정을 함께 고쳐요" },
  { role: "VIEWER", detail: "보기만 할 수 있어요" },
];

type Props = { labelledBy: string; role: LinkRole; disabled: boolean; onPick: (role: LinkRole) => void };

/** 편집자와 뷰어 가운데 하나를 고른다. */
export function RoleChoices({ labelledBy, role, disabled, onPick }: Props) {
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-col gap-2">
      {CHOICES.map((choice) => (
        <label
          key={choice.role}
          className="flex min-h-[74px] cursor-pointer items-center gap-3 rounded-[13px] border border-line px-[15px] py-[13px] outline-navy has-checked:border-[1.5px] has-checked:border-navy has-checked:bg-navy-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
        >
          <input
            type="radio"
            name="role"
            checked={choice.role === role}
            disabled={disabled}
            onChange={() => onPick(choice.role)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink-faint bg-white peer-checked:border-navy peer-checked:bg-navy"
          >
            <span className="size-[9px] rounded-full bg-white" />
          </span>
          <span className="flex min-w-0 flex-col gap-px break-keep">
            <span className="text-body font-bold">{ROLE_NAMES[choice.role]}</span>
            <span className="text-caption text-ink-soft">{choice.detail}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
