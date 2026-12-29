"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type Ref } from "react";
import { clockText, HALVES, HOURS, MINUTES, toClock, toTime, twoDigits, type Clock } from "../model/clock";

type Props = {
  ref: Ref<HTMLButtonElement>;
  /** 「13:00」. 아직 고르지 않았으면 null이다. */
  value: string | null;
  onChange: (value: string | null) => void;
};

/** 시작 시각을 고르는 칸. 오전/오후와 시를 고르면 정해지고, 분은 고르지 않으면 00분이다. */
export function TimePicker({ ref, value, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Clock>>({}); // 시각이 정해지기 전에 고른 것
  const picked: Partial<Clock> = value ? toClock(value) : draft;

  function pick(part: Partial<Clock>) {
    const { half, hour, minute = 0 } = { ...picked, ...part };
    setDraft({ ...picked, ...part });
    if (half && hour) onChange(toTime({ half, hour, minute }));
  }

  function close() {
    setOpen(false);
    setDraft({});
  }

  const focusButton = () => box.current?.querySelector("button")?.focus();

  function onKeyDown(event: KeyboardEvent) {
    const chosen = event.key === "Enter" && event.target instanceof HTMLInputElement; // 버튼에서 누른 Enter는 그 버튼이 받는다
    if (!open || (event.key !== "Escape" && !chosen)) return;
    event.preventDefault(); // 이 상자만 닫고 창은 그대로 둔다
    close();
    focusButton();
  }

  function onBlur({ currentTarget, relatedTarget }: FocusEvent) {
    if (!currentTarget.contains(relatedTarget)) close();
  }

  return (
    <div ref={box} onBlur={onBlur} onKeyDown={onKeyDown} className="relative flex flex-col gap-1.5">
      <p id="time-label" className="text-label font-bold">
        시작 시각 (안 적어도 돼요)
      </p>
      <div className="relative">
        <button
          ref={ref}
          type="button"
          aria-labelledby="time-label time-value"
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => (open ? close() : setOpen(true))}
          className={`flex h-[50px] w-full cursor-pointer items-center gap-[9px] rounded-xl bg-white pr-12 text-left text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${open ? "border-2 border-navy pl-3.5" : "border border-line pl-[15px]"}`}
        >
          <Image src="/images/icons/clock.svg" alt="" width={17} height={17} />
          <span id="time-value" className={value ? "" : "text-ink-faint"}>
            {value ? clockText(value) : "시각 고르기"}
          </span>
        </button>
        {value && (
          <button
            type="button"
            aria-label="시각 지우기"
            onClick={() => {
              close();
              onChange(null);
              focusButton(); // 이 버튼은 사라진다
            }}
            className="absolute inset-y-0 right-0 flex w-[47px] cursor-pointer items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-navy"
          >
            <Image src="/images/icons/clear.svg" alt="" width={15} height={15} />
          </button>
        )}
      </div>
      {open && <Choices picked={picked} onPick={pick} />}
    </div>
  );
}

function Choices({ picked, onPick }: { picked: Partial<Clock>; onPick: (part: Partial<Clock>) => void }) {
  const box = useRef<HTMLDivElement>(null);

  // 고른 것이 맨 위에 보이게 하고, 화살표 키로 바로 고를 수 있게 한다
  useEffect(() => {
    const chosen = box.current!.querySelectorAll<HTMLInputElement>(":checked");
    chosen.forEach(({ parentElement: row }) => {
      row!.parentElement!.scrollTop = row!.offsetTop;
    });
    (chosen[0] ?? box.current!.querySelector("input"))?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      ref={box}
      role="dialog"
      aria-label="시각 고르기"
      tabIndex={-1}
      className="absolute inset-x-0 top-full z-10 mt-1.5 flex items-start gap-1.5 rounded-[14px] border border-line bg-white p-1.5 shadow-menu outline-none"
    >
      <Column name="오전 오후" options={HALVES} chosen={picked.half} text={(half) => half} onPick={(half) => onPick({ half })} />
      <Column name="시" options={HOURS} chosen={picked.hour} text={(hour) => `${hour}시`} onPick={(hour) => onPick({ hour })} />
      <Column
        name="분"
        options={MINUTES}
        chosen={picked.minute}
        text={(minute) => `${twoDigits(minute)}분`}
        onPick={(minute) => onPick({ minute })}
      />
    </div>
  );
}

type ColumnProps<Option> = {
  name: string;
  options: Option[];
  chosen?: Option;
  text: (option: Option) => string;
  onPick: (option: Option) => void;
};

function Column<Option extends string | number>({ name, options, chosen, text, onPick }: ColumnProps<Option>) {
  return (
    <div
      role="radiogroup"
      aria-label={name}
      className="relative flex max-h-[198px] min-w-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain [scrollbar-width:thin]"
    >
      {options.map((option) => (
        <label
          key={option}
          className="flex h-[38px] shrink-0 cursor-pointer items-center justify-center rounded-[9px] text-body outline-navy hover:bg-tile has-checked:bg-navy-soft has-checked:font-bold has-checked:text-navy has-focus-visible:outline-2 has-focus-visible:-outline-offset-2"
        >
          <input
            type="radio"
            name={`time-${name}`}
            checked={option === chosen}
            onChange={() => onPick(option)}
            className="sr-only"
          />
          {text(option)}
        </label>
      ))}
    </div>
  );
}
