/** 피그마의 「참석자」 색. 일행 순서대로 써서 같은 사람은 어디서나 같은 색이다. */
const COLORS = ["#ffd9d3", "#cdebdd", "#ffe7b3", "#cfe4f8", "#e2dbf6"];

export const memberColor = (index: number) => COLORS[index % COLORS.length];
