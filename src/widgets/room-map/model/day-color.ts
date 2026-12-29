/** 피그마의 「일차/1」~「일차/10」. 11일차부터는 처음 색부터 다시 쓴다 (F-MAP-03). */
const DAY_COLORS = [
  "#ff7766",
  "#4a63d2",
  "#ffc34f",
  "#2f9e7e",
  "#c2559b",
  "#35a3d6",
  "#8a6bd1",
  "#8f9a2c",
  "#b5652b",
  "#127c86",
];

/** 피그마의 「일차/담지 않음」 */
export const NO_DAY_COLOR = "#8a93a1";

export function dayColor(day: number) {
  return DAY_COLORS[(day - 1) % DAY_COLORS.length];
}
