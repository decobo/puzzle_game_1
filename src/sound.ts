import type { GameEvent } from './game';

/**
 * 効果音。音源ファイルは持たず、Web Audio API で波形から音を合成する。
 * （ファイルを置かないので読み込み待ちがなく、公開サイトも軽いまま）
 */

/** ミュート設定の保存先（localStorage のキー） */
const MUTE_KEY = 'puzzle:muted';

/** ブラウザの音の出口。最初のユーザー操作まで作らない（下の unlockAudio 参照） */
let audio: AudioContext | null = null;

/** localStorage が使えない環境（プライベートモード等）でも落ちないようにする */
function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

let muted = loadMuted();

/** いまミュート中か */
export function isMuted(): boolean {
  return muted;
}

/** ミュートを切り替える。切り替え後の状態を返す */
export function toggleMute(): boolean {
  muted = !muted;
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // 保存できなくても、このセッション中の切り替えは効く
  }
  return muted;
}

/**
 * 音を出せる状態にする。
 * ブラウザはユーザーが何か操作するまで音を鳴らせない決まりなので、
 * 最初のキー入力・クリックのタイミングで呼ぶ。
 */
export function unlockAudio(): void {
  if (!audio) audio = new AudioContext();
  if (audio.state === 'suspended') void audio.resume();
}

/** 鳴らす音1つぶんの指定 */
type Tone = {
  /** 鳴り始めの高さ（Hz） */
  freq: number;
  /** 鳴り終わりの高さ（Hz）。省略すると変化しない */
  endFreq?: number;
  /** 長さ（秒） */
  duration: number;
  /** 波形（square = ファミコン風、triangle = やわらかい、sawtooth = ざらついた） */
  wave?: OscillatorType;
  /** 音量（0〜1） */
  volume?: number;
};

/** 音を1つ鳴らす。delay（秒）を渡すと少し遅らせて鳴らせる */
function playTone(tone: Tone, delay = 0): void {
  if (!audio || muted) return;

  const { freq, endFreq = freq, duration, wave = 'square', volume = 0.2 } = tone;
  const start = audio.currentTime + delay;
  const end = start + duration;

  // 音の高さ
  const osc = audio.createOscillator();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, end);

  // 音量の変化。いきなり鳴らす／止めるとプツッとノイズが入るので、
  // 立ち上がりを 10ms かけ、最後はゼロに向かって減衰させる
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(end);
}

/** ド（C5）を基準に、半音 n 個ぶん上げた高さ（Hz） */
function pitch(semitones: number): number {
  return 523.25 * Math.pow(2, semitones / 12);
}

/** ゲーム中の出来事に応じた効果音を鳴らす */
export function playSound(event: GameEvent): void {
  switch (event.type) {
    case 'move':
      playTone({ freq: 220, duration: 0.04, wave: 'square', volume: 0.07 });
      return;

    case 'rotate':
      playTone({ freq: 330, endFreq: 440, duration: 0.06, wave: 'triangle', volume: 0.1 });
      return;

    case 'land':
      playTone({ freq: 180, endFreq: 70, duration: 0.1, wave: 'square', volume: 0.14 });
      return;

    case 'clear': {
      // 連鎖が進むほど高い音にして気持ちよくする（上がり続けないよう頭打ちにする）
      const step = Math.min(event.chain - 1, 8) * 2;
      playTone({ freq: pitch(step), duration: 0.12, wave: 'triangle', volume: 0.18 });
      playTone({ freq: pitch(step + 4), duration: 0.16, wave: 'triangle', volume: 0.18 }, 0.07);
      return;
    }

    case 'gameover':
      playTone({ freq: 440, endFreq: 110, duration: 0.7, wave: 'sawtooth', volume: 0.14 });
      return;
  }
}
