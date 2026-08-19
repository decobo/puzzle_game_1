import { CELL, COLS, ROWS, EMPTY, COLOR_STYLES, type Color } from './constants';
import { getPieceCells, type Piece } from './piece';
import { getClearProgress, type Game } from './game';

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

/** ブロック1個の描き方の調整（消える演出で使う） */
type BlockStyle = {
  /** 不透明度（0〜1） */
  alpha?: number;
  /** 大きさの倍率（1 = 等倍） */
  scale?: number;
};

/** 色付きブロックを1個描く（丸いぷよ風） */
export function drawBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: Color,
  style: BlockStyle = {},
): void {
  const { alpha = 1, scale = 1 } = style;
  const colors = COLOR_STYLES[color];
  const cx = x * CELL + CELL / 2;
  const cy = y * CELL + CELL / 2;
  const r = (CELL / 2 - 2) * scale;
  if (r <= 0) return;

  ctx.globalAlpha = alpha;

  // 本体
  ctx.fillStyle = colors.fill;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // 左上のハイライト（立体感を出す）
  ctx.fillStyle = colors.light;
  ctx.beginPath();
  ctx.arc(cx - r * 0.3, cy - r * 0.3, r * 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
}

/** 消えかけているブロックの見た目（点滅しながら少し縮む） */
function clearingStyle(progress: number): BlockStyle {
  // 進み具合に合わせて 3回ほど明滅させる
  const blink = Math.abs(Math.cos(progress * Math.PI * 3));
  return { alpha: 0.25 + 0.75 * blink, scale: 1 - progress * 0.3 };
}

/** 盤面に固定されているブロックを描く */
function drawBoard(ctx: CanvasRenderingContext2D, game: Game): void {
  // 消えかけのマスを引きやすいように "x,y" の集合にしておく
  const clearing = new Set(game.clearing.map((cell) => `${cell.x},${cell.y}`));
  const style = clearingStyle(getClearProgress(game));

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const cell = game.board[y][x];
      if (cell === EMPTY) continue;
      drawBlock(ctx, x, y, cell, clearing.has(`${x},${y}`) ? style : {});
    }
  }
}

/** 操作中の2個組ブロックを描く */
function drawPiece(ctx: CanvasRenderingContext2D, piece: Piece): void {
  for (const cell of getPieceCells(piece)) {
    drawBlock(ctx, cell.x, cell.y, cell.color);
  }
}

/** 連鎖中に「◯連鎖！」と出す */
function drawChain(ctx: CanvasRenderingContext2D, chain: number): void {
  ctx.fillStyle = '#ffe28a';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${chain} 連鎖！`, (COLS * CELL) / 2, (ROWS * CELL) / 3);
}

/** ゲームオーバー時に上から重ねる暗幕と文字 */
function drawGameOver(ctx: CanvasRenderingContext2D, game: Game): void {
  const cx = (COLS * CELL) / 2;
  const cy = (ROWS * CELL) / 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#e8e8ea';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('GAME OVER', cx, cy - 32);

  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`${game.score}`, cx, cy + 4);

  ctx.fillStyle = '#9a9aa5';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`最大 ${game.maxChain} 連鎖`, cx, cy + 30);
  ctx.fillText('R キーでリスタート', cx, cy + 54);
}

/** NEXT 表示用の小さなキャンバス1枚ぶんのサイズ（マス数） */
export const NEXT_COLS = 1;
export const NEXT_ROWS = 2;

/**
 * NEXT のブロックを小さなキャンバスに描く。
 * 出現直後の向き（子が上・軸が下）で固定して見せる。
 */
export function renderNext(ctx: CanvasRenderingContext2D, piece: Piece): void {
  ctx.clearRect(0, 0, NEXT_COLS * CELL, NEXT_ROWS * CELL);
  drawBlock(ctx, 0, 0, piece.childColor);
  drawBlock(ctx, 0, 1, piece.axisColor);
}

/** 画面全体を1フレーム分描き直す */
export function render(ctx: CanvasRenderingContext2D, game: Game): void {
  drawBackground(ctx);
  drawGrid(ctx);
  drawBoard(ctx, game);
  if (game.piece) drawPiece(ctx, game.piece);
  if (game.chain >= 2) drawChain(ctx, game.chain);
  if (game.over) drawGameOver(ctx, game);
}
