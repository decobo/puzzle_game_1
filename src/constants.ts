/** 盤面のサイズ（マス数） */
export const COLS = 6;
export const ROWS = 12;

/** 1マスのピクセルサイズ */
export const CELL = 32;

/** 何個つながったら消えるか（重ければ 4 に上げる） */
export const MIN_MATCH = 3;

/** 自然落下の間隔（ミリ秒）。この時間ごとに1段落ちる */
export const FALL_INTERVAL_MS = 700;

/** ↓を押している間の落下間隔（ミリ秒） */
export const SOFT_DROP_INTERVAL_MS = 50;

/** ブロックが点滅しながら消えるまでの時間（ミリ秒） */
export const CLEAR_DURATION_MS = 400;

/** 消えたあと、次の連鎖の判定に移るまでの間（ミリ秒） */
export const SETTLE_DURATION_MS = 150;

/** ブロック1個を消したときの基礎点 */
export const SCORE_PER_BLOCK = 10;

/**
 * 連鎖ボーナス（何連鎖目か → 得点の倍率）。
 * 添字は「連鎖数 - 1」。表を超えた連鎖は最後の値を使う。
 */
export const CHAIN_BONUS = [1, 2, 4, 8, 16, 32, 64, 96, 128, 160, 192, 224, 256];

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
