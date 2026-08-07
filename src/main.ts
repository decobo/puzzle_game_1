import './style.css';
import { CELL, COLS, ROWS } from './constants';
import { createBoard, setCell } from './board';
import { createPiece } from './piece';
import { render } from './render';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
canvas.width = COLS * CELL;
canvas.height = ROWS * CELL;

const ctx = canvas.getContext('2d')!;

const board = createBoard();

// フェーズ1の表示確認用：底に何個か置いてみる（フェーズ2以降で削除する）
setCell(board, 0, ROWS - 1, 1);
setCell(board, 1, ROWS - 1, 2);
setCell(board, 1, ROWS - 2, 2);
setCell(board, 3, ROWS - 1, 3);
setCell(board, 5, ROWS - 1, 4);

const piece = createPiece();

render(ctx, board, piece);
