/**
 * 카드의 모양. chosen은 지도에서 핀을 누른 것, left는 끌고 가서 비어 있는 원래 자리,
 * held는 마우스나 손가락으로 든 것, moving은 키보드로 옮기는 것이다.
 */
export type CardLook = "plain" | "chosen" | "left" | "held" | "moving";

const LOOKS: Record<CardLook, string> = {
  plain: "border border-line bg-white",
  chosen: "border border-navy bg-white",
  left: "border border-line bg-field shadow-left *:opacity-28",
  held: "border border-navy/22 bg-white shadow-held",
  moving: "border-2 border-navy bg-white shadow-held",
};

export const cardLook = (look: CardLook) => LOOKS[look];
