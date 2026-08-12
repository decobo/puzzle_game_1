import { CELL, COLS, ROWS, EMPTY, COLOR_STYLES, type Color } from './constants';
import type { Board } from './board';
import { getPieceCells, type Piece } from './piece';

/** 盤面の背景を塗る */
function drawBackground(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#1f1f26';
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
}

/** マス目の線を引く */
function drawGrid(ctx: CanvasRenderingContext2D): void {
  ctx.strokeStyle = '#2e2e38';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, ROWS * CELL);
  }
  for (let y = 1; y < ROWS; y++) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(COLS * CELL, y * CELL + 0.5);
  }
  ctx.stroke();
}

/** 色付きブロックを1個描く（丸いぷよ風） */
export function drawBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: Color,
): void {
  const style = COLOR_STYLES[color];
  const cx = x * CELL + CELL / 2;
  const cy = y * CELL + CELL / 2;
  const r = CELL / 2 - 2;

  // 本体
  ctx.fillStyle = style.fill;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 左上のハイライト（立体感を出す）
  ctx.fillStyle = style.light;
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
}

/** 盤面に固定されているブロックを描く */
function drawBoard(ctx: CanvasRenderingContext2D, board: Board): void {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = board[y][x];
      if (cell !== EMPTY) drawBlock(ctx, x, y, cell);
    }
  }
}

/** 操作中の2個組ブロックを描く */
function drawPiece(ctx: CanvasRenderingContext2D, piece: Piece): void {
  for (const cell of getPieceCells(piece)) {
    drawBlock(ctx, cell.x, cell.y, cell.color);
  }
}

/** ゲームオーバー時に上から重ねる暗幕と文字 */
function drawGameOver(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

  ctx.fillStyle = '#e8e8ea';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GAME OVER', (COLS * CELL) / 2, (ROWS * CELL) / 2);
}

/** 画面全体を1フレーム分描き直す */
export function render(
  ctx: CanvasRenderingContext2D,
  board: Board,
  piece: Piece | null,
  isOver = false,
): void {
  drawBackground(ctx);
  drawGrid(ctx);
  drawBoard(ctx, board);
  if (piece && !isOver) drawPiece(ctx, piece);
  if (isOver) drawGameOver(ctx);
}
