import './style.css';
import { CELL, COLS, ROWS } from './constants';
import {
  createGame,
  moveLeft,
  moveRight,
  resetGame,
  rotateLeft,
  rotateRight,
  setSoftDrop,
  update,
} from './game';
import { render } from './render';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
canvas.width = COLS * CELL;
canvas.height = ROWS * CELL;

const ctx = canvas.getContext('2d')!;

const scoreEl = document.querySelector<HTMLElement>('#score')!;
const maxChainEl = document.querySelector<HTMLElement>('#max-chain')!;
const restartButton = document.querySelector<HTMLButtonElement>('#restart')!;

const game = createGame();

// --- キーボード操作 ---
window.addEventListener('keydown', (e) => {
  // 文字キーは e.code で見る（大文字・小文字やキーボード配列の影響を受けないため）
  switch (e.code) {
    case 'ArrowLeft':
      moveLeft(game);
      break;
    case 'ArrowRight':
      moveRight(game);
      break;
    case 'ArrowDown':
      setSoftDrop(game, true);
      break;
    // 回転は押しっぱなしの自動リピートでは効かせない（回りすぎるため）
    case 'KeyZ':
      if (!e.repeat) rotateLeft(game);
      break;
    case 'KeyX':
    case 'ArrowUp':
      if (!e.repeat) rotateRight(game);
      break;
    case 'KeyR':
      if (!e.repeat) resetGame(game);
      break;
    default:
      return;
  }
  // 矢印キーでページがスクロールしないようにする
  e.preventDefault();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown') setSoftDrop(game, false);
});

restartButton.addEventListener('click', () => {
  resetGame(game);
  // ボタンにフォーカスが残っていると、以降の Enter / Space で再スタートしてしまう
  restartButton.blur();
});

// --- スコア表示（値が変わったときだけ DOM を書き換える）---
let shownScore = -1;
let shownMaxChain = -1;

function updateHud(): void {
  if (game.score !== shownScore) {
    scoreEl.textContent = String(game.score);
    shownScore = game.score;
  }
  if (game.maxChain !== shownMaxChain) {
    maxChainEl.textContent = String(game.maxChain);
    shownMaxChain = game.maxChain;
  }
}

// --- ゲームループ ---
let lastTime = performance.now();

function frame(now: number): void {
  // タブを離れて戻ったときに大量に落ちないよう、1フレームの上限を決めておく
  const deltaMs = Math.min(now - lastTime, 100);
  lastTime = now;

  update(game, deltaMs);
  render(ctx, game);
  updateHud();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
