import { FALL_INTERVAL_MS, SOFT_DROP_INTERVAL_MS } from './constants';
import { createBoard, isEmpty, setCell, type Board } from './board';
import { createPiece, getPieceCells, type Piece, type Rotation } from './piece';

/** ゲーム全体の状態 */
export type Game = {
  board: Board;
  /** 操作中の2個組ブロック */
  piece: Piece;
  /** 前回の落下からの経過時間（ミリ秒） */
  fallElapsed: number;
  /** ↓を押しているか（高速落下中か） */
  softDrop: boolean;
  /** ゲームオーバーになったか */
  over: boolean;
};

/** 新しいゲームを始める */
export function createGame(): Game {
  return {
    board: createBoard(),
    piece: createPiece(),
    fallElapsed: 0,
    softDrop: false,
    over: false,
  };
}

/** そのブロックを盤面のその位置に置けるか（壁・床・他ブロックとの衝突判定） */
function canPlace(board: Board, piece: Piece): boolean {
  return getPieceCells(piece).every((cell) => isEmpty(board, cell.x, cell.y));
}

/** ブロックを dx, dy だけ動かせるなら動かす。動かせたら true */
function tryMove(game: Game, dx: number, dy: number): boolean {
  if (game.over) return false;
  const moved: Piece = { ...game.piece, x: game.piece.x + dx, y: game.piece.y + dy };
  if (!canPlace(game.board, moved)) return false;
  game.piece = moved;
  return true;
}

/** 左に1マス動かす */
export function moveLeft(game: Game): boolean {
  return tryMove(game, -1, 0);
}

/** 右に1マス動かす */
export function moveRight(game: Game): boolean {
  return tryMove(game, 1, 0);
}

/** 回転の向き。1 = 右回り（時計回り）、-1 = 左回り（反時計回り） */
export type RotateDirection = 1 | -1;

/**
 * 90度回転させる。
 * そのままだと壁や床にめり込む場合は、少しずらして回転させる（壁キック）。
 */
export function rotate(game: Game, direction: RotateDirection): boolean {
  if (game.over) return false;

  // -1 のときに負の数にならないよう 4 を足してから割った余りを取る
  const rotation = ((game.piece.rotation + direction + 4) % 4) as Rotation;
  const kicks = [
    { dx: 0, dy: 0 }, // ずらさない
    { dx: -1, dy: 0 }, // 右の壁に当たったとき用
    { dx: 1, dy: 0 }, // 左の壁に当たったとき用
    { dx: 0, dy: -1 }, // 床に当たったとき用（1段持ち上げる）
  ];

  for (const kick of kicks) {
    const rotated: Piece = {
      ...game.piece,
      rotation,
      x: game.piece.x + kick.dx,
      y: game.piece.y + kick.dy,
    };
    if (canPlace(game.board, rotated)) {
      game.piece = rotated;
      return true;
    }
  }
  return false;
}

/** 右回り（時計回り）に回転させる */
export function rotateRight(game: Game): boolean {
  return rotate(game, 1);
}

/** 左回り（反時計回り）に回転させる */
export function rotateLeft(game: Game): boolean {
  return rotate(game, -1);
}

/** ↓の押し／離しを切り替える */
export function setSoftDrop(game: Game, on: boolean): void {
  // 自然落下ぶんの溜まった時間で一気に何段も落ちないように切り詰める
  if (on && !game.softDrop) {
    game.fallElapsed = Math.min(game.fallElapsed, SOFT_DROP_INTERVAL_MS);
  }
  game.softDrop = on;
}

/** 操作中のブロックを盤面に固定し、次のブロックを出す */
function lockPiece(game: Game): void {
  for (const cell of getPieceCells(game.piece)) {
    setCell(game.board, cell.x, cell.y, cell.color);
  }

  const next = createPiece();
  // 出現位置がすでに埋まっていたらゲームオーバー
  if (!canPlace(game.board, next)) {
    game.over = true;
    return;
  }

  game.piece = next;
  game.softDrop = false;
  game.fallElapsed = 0;
}

/** 1段落とす。落ちられなければ着地とみなして固定する */
function stepDown(game: Game): void {
  if (tryMove(game, 0, 1)) return;
  lockPiece(game);
}

/** 経過時間ぶんゲームを進める（ゲームループから毎フレーム呼ぶ） */
export function update(game: Game, deltaMs: number): void {
  if (game.over) return;

  const interval = game.softDrop ? SOFT_DROP_INTERVAL_MS : FALL_INTERVAL_MS;
  game.fallElapsed += deltaMs;

  while (game.fallElapsed >= interval) {
    game.fallElapsed -= interval;
    stepDown(game);
    if (game.over) return;
  }
}
