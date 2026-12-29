import Image from "next/image";

export type Warning = { title: string; detail: string };

const TONES = {
  danger: { style: "bg-danger-soft text-danger", icon: "warning" },
  apricot: { style: "bg-apricot text-apricot-ink", icon: "warning-apricot" },
};

/** 빨간 상자는 실패했을 때, 살구 상자는 실패는 아니지만 지금 쓸 수 없을 때 쓴다. */
export function WarningBox({ title, detail, tone = "danger" }: Warning & { tone?: keyof typeof TONES }) {
  const { style, icon } = TONES[tone];
  return (
    <div role="alert" className={`flex w-full gap-2.5 rounded-xl px-[15px] py-[13px] text-left ${style}`}>
      <Image src={`/images/icons/${icon}.svg`} alt="" width={18} height={18} className="self-start" />
      <div className="flex min-w-0 flex-col gap-0.5 break-keep">
        <p className="text-label font-bold">{title}</p>
        <p className="text-caption">{detail}</p>
      </div>
    </div>
  );
}
