"use client";

import { saveMemberTheme, themeColors, useMemberTheme, type MemberTheme } from "@/entities/room";

const CHOICES: { theme: MemberTheme; label: string }[] = [
  { theme: "soft", label: "연한 색" },
  { theme: "medium", label: "중간 색" },
  { theme: "strong", label: "진한 색" },
];

/** 일행 얼굴의 색을 고른다. 고르면 바로 바뀌고 이 브라우저에만 남는다. */
export function MemberColorPicker() {
  const picked = useMemberTheme();

  return (
    <section className="flex w-full flex-col gap-3.5 rounded-[18px] border border-line bg-white px-4 py-5 sm:px-[22px]">
      <div className="flex flex-col gap-0.5 break-keep">
        <h2 id="member-color" className="text-body font-bold">
          일행 색
        </h2>
        <p className="text-caption text-ink-soft">회의실의 일행 얼굴 색이에요. 내 화면에서만 바뀌어요.</p>
      </div>
      <div role="radiogroup" aria-labelledby="member-color" className="flex flex-col gap-2">
        {CHOICES.map(({ theme, label }) => (
          <label
            key={theme}
            className="flex min-h-[52px] cursor-pointer flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[13px] border border-line px-[15px] py-3 outline-navy has-checked:border-[1.5px] has-checked:border-navy has-checked:bg-navy-soft has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name="member-color"
              checked={theme === picked}
              onChange={() => saveMemberTheme(theme)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className="flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink-faint bg-white peer-checked:border-navy peer-checked:bg-navy"
            >
              <span className="size-[9px] rounded-full bg-white" />
            </span>
            <span className="flex-1 text-body font-bold whitespace-nowrap">{label}</span>
            <span aria-hidden="true" className="flex shrink-0">
              {themeColors(theme).map((color) => (
                <span key={color} className="size-6 rounded-full border-[1.5px] border-white not-first:-ml-[7px]" style={{ backgroundColor: color }} />
              ))}
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
