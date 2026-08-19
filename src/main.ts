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
  takeEvents,
  update,
} from './game';
import type { Piece } from './piece';
import { NEXT_COLS, NEXT_ROWS, render, renderNext } from './render';
import { isMuted, playSound, toggleMute, unlockAudio } from './sound';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
canvas.width = COLS * CELL;
canvas.height = ROWS * CELL;

const ctx = canvas.getContext('2d')!;

const nextCanvas = document.querySelector<HTMLCanvasElement>('#next')!;
nextCanvas.width = NEXT_COLS * CELL;
nextCanvas.height = NEXT_ROWS * CELL;

const nextCtx = nextCanvas.getContext('2d')!;

const scoreEl = document.querySelector<HTMLElement>('#score')!;
const maxChainEl = document.querySelector<HTMLElement>('#max-chain')!;
const restartButton = document.querySelector<HTMLButtonElement>('#restart')!;
const muteButton = document.querySelector<HTMLButtonElement>('#mute')!;

const game = createGame();

// --- 効果音 ---
// ブラウザはユーザーが操作するまで音を鳴らせないので、最初の操作で音を有効にする
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('pointerdown', unlockAudio, { once: true });

function updateMuteButton(): void {
  muteButton.textContent = isMuted() ? '音を出す（M）' : '音を消す（M）';
}

updateMuteButton();

muteButton.addEventListener('click', () => {
  toggleMute();
  updateMuteButton();
  // ボタンにフォーカスが残ると、以降の Enter / Space でまた切り替わってしまう
  muteButton.blur();
});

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
    case 'KeyM':
      if (!e.repeat) {
        toggleMute();
        updateMuteButton();
      }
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

// --- NEXT 表示（中身が変わったときだけ描き直す）---
// game.next は次のブロックが出るたびに新しいオブジェクトに差し替わるので、
// 同じものかどうかは中身を比べなくても === だけで判定できる
let shownNext: Piece | null = null;

function updateNext(): void {
  if (game.next === shownNext) return;
  renderNext(nextCtx, game.next);
  shownNext = game.next;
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
  updateNext();
  for (const event of takeEvents(game)) playSound(event);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
