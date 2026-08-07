import { COLS, ROWS, EMPTY, type Cell } from './constants';

/**
 * 盤面。board[y][x] でアクセスする（y=0 が一番上の段）。
 */
export type Board = Cell[][];

/** 空の盤面を作る */
export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(EMPTY));
}

/** 座標が盤面の中に収まっているか */
export function isInside(x: number, y: number): boolean {
  return x >= 0 && x < COLS && y >= 0 && y < ROWS;
}

/** マスの値を取り出す（盤外は EMPTY 扱いにせず undefined を返さないよう注意） */
export function getCell(board: Board, x: number, y: number): Cell {
  if (!isInside(x, y)) return EMPTY;
  return board[y][x];
}

/** マスに色を置く（盤外は無視） */
export function setCell(board: Board, x: number, y: number, cell: Cell): void {
  if (!isInside(x, y)) return;
  board[y][x] = cell;
}

/** そのマスが空いているか（盤外は「空いていない」＝置けない） */
export function isEmpty(board: Board, x: number, y: number): boolean {
  return isInside(x, y) && board[y][x] === EMPTY;
}
