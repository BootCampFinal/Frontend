import Image from "next/image";
import type { Warning } from "../model/check-room";

export function WarningBox({ title, detail }: Warning) {
  return (
    <div role="alert" className="flex gap-2.5 rounded-xl bg-danger-soft px-[15px] py-[13px] text-danger">
      <Image src="/images/icons/warning.svg" alt="" width={18} height={18} className="self-start" />
      <div className="flex min-w-0 flex-col gap-0.5 break-keep">
        <p className="text-label font-bold">{title}</p>
        <p className="text-caption">{detail}</p>
      </div>
    </div>
  );
}
