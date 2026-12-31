import Image from "next/image";
import { REGIONS, TRANSPORTS, type Journey } from "../model/journey";
import { TONES } from "./tones";
import { TransportIcon } from "./transport-icon";

type Props = { journey: Journey; onChange: (changed: Partial<Journey>) => void };

/** 출발지, 도착지, 교통수단을 고른다. 모두 비워 둘 수 있다. */
export function JourneyPicker({ journey, onChange }: Props) {
  return (
    <>
      <div className="flex gap-2.5">
        <PlaceSelect label="출발지" value={journey.departure} onChange={(departure) => onChange({ departure })} />
        <PlaceSelect label="도착지" value={journey.destination} onChange={(destination) => onChange({ destination })} />
      </div>
      <div role="group" aria-labelledby="transport-label" className="flex flex-col gap-2">
        <span id="transport-label" className="text-label font-bold">
          무엇을 타고 가나요?
        </span>
        <div className="grid grid-cols-5 gap-1.5 sm:gap-[7px]">
          {TRANSPORTS.map(({ code, name, tone }) => {
            const picked = journey.transport === code;
            const look = picked
              ? `font-bold ring-2 ring-current ring-inset ${TONES[tone]}`
              : "border border-line bg-white hover:bg-tile";
            return (
              <button
                key={code}
                type="button"
                aria-pressed={picked}
                onClick={() => onChange({ transport: picked ? null : code })} // 한 번 더 누르면 정하지 않은 것으로 돌아간다
                className={`flex h-[72px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl text-caption focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy ${look}`}
              >
                <span className={picked ? "" : "text-ink-soft"}>
                  <TransportIcon transport={code} />
                </span>
                {name}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

type SelectProps = { label: string; value: string | null; onChange: (value: string | null) => void };

function PlaceSelect({ label, value, onChange }: SelectProps) {
  const listed = value === null || REGIONS.some(({ places }) => places.includes(value));

  return (
    <label className="flex min-w-0 flex-1 flex-col items-start gap-1.5 text-label font-bold">
      {label}
      <span className="relative w-full">
        <select
          value={value ?? ""}
          onChange={(event) => onChange(event.target.value || null)}
          className={`h-[50px] w-full cursor-pointer appearance-none truncate rounded-xl border border-line bg-white pr-10 pl-[15px] text-body font-normal outline-none focus:border-navy focus:ring-1 focus:ring-navy ${value ? "" : "text-ink-faint"}`}
        >
          <option value="">미정</option>
          {!listed && <option>{value}</option>}
          {REGIONS.map(({ name, places }) => (
            <optgroup key={name} label={name}>
              {places.map((place) => (
                <option key={place}>{place}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <Image
          src="/images/icons/down.svg"
          alt=""
          width={17}
          height={17}
          className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
        />
      </span>
    </label>
  );
}
