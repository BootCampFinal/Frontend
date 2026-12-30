import Image from "next/image";
import { PrimaryButton } from "@/shared/ui";

/** 지도를 불러오지 못했을 때 지도 자리에 나오는 안내 (F-MAP-07). 일정과 후보지는 그대로 쓸 수 있다. */
export function MapFailed({ editable, onRetry }: { editable: boolean; onRetry: () => void }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center overflow-y-auto bg-page px-5 pt-[122px] pb-6 text-center lg:py-6">
      <Image src="/images/coral-map.svg" alt="" width={131} height={170} className="h-[137px] w-auto shrink-0 lg:mt-auto lg:h-[170px]" />
      <div role="alert" className="mt-5 break-keep lg:mt-[22px]">
        <p className="text-panel font-bold text-ink-strong lg:text-notice lg:text-ink">지도를 불러오지 못했어요</p>
        <p className="mt-1.5 text-body text-ink-soft lg:mt-2">
          <span className={editable ? "lg:hidden" : ""}>일정과 후보지는 그대로 볼 수 있어요.</span>
          {editable && <span className="max-lg:hidden">일정은 그대로 고칠 수 있어요.</span>}
        </p>
      </div>
      <PrimaryButton icon="refresh" onClick={onRetry} className="mt-[22px] h-[52px] lg:mb-auto lg:h-11">
        <span className="lg:hidden">다시 불러오기</span>
        <span className="max-lg:hidden">다시 시도</span>
      </PrimaryButton>
    </div>
  );
}
