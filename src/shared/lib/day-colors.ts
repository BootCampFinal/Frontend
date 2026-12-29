/** 일차별 핀 색. 피그마의 「지도 핀」 색이고 11일차부터는 처음부터 다시 쓴다. */
const DAY_COLORS = ["#ff7766", "#4a63d2", "#ffc34f", "#2f9e7e", "#c2559b", "#35a3d6", "#8a6bd1", "#8f9a2c", "#b5652b", "#127c86"];

/** day는 1부터 센다. */
export const dayColor = (day: number) => DAY_COLORS[(day - 1) % DAY_COLORS.length];
