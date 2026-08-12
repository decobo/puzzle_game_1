import { COLS, ROWS, EMPTY, MIN_MATCH } from './constants';
import { isInside, setCell, type Board } from './board';

/** 盤面上の1マスの位置 */
export type Point = { x: number; y: number };

/** 上下左右の4方向（斜めはつながり扱いにしない） */
const NEIGHBORS: readonly Point[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

/**
 * 同じ色が MIN_MATCH 個以上つながっている塊をすべて探す。
 * 1マスを起点に、同色の隣を幅優先探索（BFS）でたどって塊を集める。
 */
export function findGroups(board: Board): Point[][] {
  // 一度調べたマスを二重に数えないための記録
  const visited = Array.from({ length: ROWS }, () => Array<boolean>(COLS).fill(false));
  const groups: Point[][] = [];

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const color = board[y][x];
      if (color === EMPTY || visited[y][x]) continue;

      const group: Point[] = [];
      const queue: Point[] = [{ x, y }];
      visited[y][x] = true;

      while (queue.length > 0) {
        const point = queue.shift()!;
        group.push(point);

        for (const dir of NEIGHBORS) {
          const nx = point.x + dir.x;
          const ny = point.y + dir.y;
          if (!isInside(nx, ny)) continue;
          if (visited[ny][nx]) continue;
          if (board[ny][nx] !== color) continue;

          visited[ny][nx] = true;
          queue.push({ x: nx, y: ny });
        }
      }

      if (group.length >= MIN_MATCH) groups.push(group);
    }
  }

  return groups;
}

/** 指定したマスを空にする */
export function clearCells(board: Board, cells: readonly Point[]): void {
  for (const cell of cells) {
    setCell(board, cell.x, cell.y, EMPTY);
  }
}

/**
 * 浮いているブロックを下まで落とす（重力）。
 * 各列を下から見ていき、ブロックを下から順に詰め直す。
 * 1つでも動いたら true を返す。
 */
export function applyGravity(board: Board): boolean {
  let moved = false;

  for (let x = 0; x < COLS; x++) {
    // 次にブロックを置く段。下から順に埋めていく
    let writeY = ROWS - 1;

    for (let y = ROWS - 1; y >= 0; y--) {
      const cell = board[y][x];
      if (cell === EMPTY) continue;

      if (y !== writeY) {
        board[writeY][x] = cell;
        board[y][x] = EMPTY;
        moved = true;
      }
      writeY--;
    }
  }

  return moved;
}
