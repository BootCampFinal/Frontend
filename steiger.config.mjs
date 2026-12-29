import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

// 규칙의 원본은 Docs의 conventions.md다
export default defineConfig([
  ...fsd.configs.recommended,
  {
    rules: {
      // 행동마다 features에 두려고 끈다. 켜면 한 곳에서만 쓰는 폴더를 쓰는 곳에 합치라고 알린다
      "fsd/insignificant-slice": "off",
    },
  },
]);
