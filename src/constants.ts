/** 盤面のサイズ（マス数） */
export const COLS = 6;
export const ROWS = 12;

/** 1マスのピクセルサイズ */
export const CELL = 32;

/** 何個つながったら消えるか（重ければ 4 に上げる） */
export const MIN_MATCH = 3;

/** 空きマスを表す値 */
export const EMPTY = 0;

/** ブロックの色（1〜4）。EMPTY(0) と区別するため 1 始まり */
export type Color = 1 | 2 | 3 | 4;

/** 盤面の1マス：空き or 色 */
export type Cell = typeof EMPTY | Color;

/** 使用する色の一覧 */
export const COLORS: Color[] = [1, 2, 3, 4];

/** 色 → 描画色（本体, ハイライト） */
export const COLOR_STYLES: Record<Color, { fill: string; light: string }> = {
  1: { fill: '#e5484d', light: '#ff8a8d' }, // 赤
  2: { fill: '#46a758', light: '#8fd79c' }, // 緑
  3: { fill: '#3b82f6', light: '#8fbcff' }, // 青
  4: { fill: '#f5c542', light: '#ffe28a' }, // 黄
};
