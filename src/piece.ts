import { COLORS, COLS, type Color } from './constants';

/**
 * 回転の向き。軸ブロックから見て、子ブロックがどちらにあるか。
 * 0 = 上, 1 = 右, 2 = 下, 3 = 左
 */
export type Rotation = 0 | 1 | 2 | 3;

/** 回転の向き → 子ブロックの相対座標 */
const ROTATION_OFFSET: Record<Rotation, { dx: number; dy: number }> = {
  0: { dx: 0, dy: -1 },
  1: { dx: 1, dy: 0 },
  2: { dx: 0, dy: 1 },
  3: { dx: -1, dy: 0 },
};

/** 操作中の2個組ブロック */
export type Piece = {
  /** 軸ブロックの位置（回転の中心） */
  x: number;
  y: number;
  rotation: Rotation;
  /** 軸ブロックの色 */
  axisColor: Color;
  /** 子ブロックの色 */
  childColor: Color;
};

/** 盤面上での軸・子ブロックの座標と色を求める */
export function getPieceCells(
  piece: Piece,
): { x: number; y: number; color: Color }[] {
  const offset = ROTATION_OFFSET[piece.rotation];
  return [
    { x: piece.x, y: piece.y, color: piece.axisColor },
    { x: piece.x + offset.dx, y: piece.y + offset.dy, color: piece.childColor },
  ];
}

/** ランダムな色を1つ選ぶ */
function randomColor(): Color {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

/** 新しい2個組ブロックを、盤面の上端中央に作る */
export function createPiece(): Piece {
  return {
    x: Math.floor(COLS / 2) - 1,
    y: 1, // 子ブロックが上（y-1 = 0）に入るよう、軸は1段目から
    rotation: 0,
    axisColor: randomColor(),
    childColor: randomColor(),
  };
}
