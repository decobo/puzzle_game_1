import {
  CHAIN_BONUS,
  CLEAR_DURATION_MS,
  FALL_INTERVAL_MS,
  SCORE_PER_BLOCK,
  SETTLE_DURATION_MS,
  SOFT_DROP_INTERVAL_MS,
} from './constants';
import { createBoard, isEmpty, setCell, type Board } from './board';
import { createPiece, getPieceCells, type Piece, type Rotation } from './piece';
import { applyGravity, clearCells, findGroups, type Point } from './chain';

/**
 * ゲームの進行状態。
 * - control  … プレイヤーがブロックを操作している
 * - clearing … つながったブロックが点滅して消えるのを待っている
 * - settling … 消えたあと、次の連鎖を判定するまでの短い待ち
 */
export type Phase = 'control' | 'clearing' | 'settling';

/**
 * ゲーム中に起きた出来事。効果音を鳴らすために使う。
 * ここでは「何が起きたか」を記録するだけで、音は鳴らさない。
 * （game.ts をブラウザに依存しない＝テストしやすい状態に保つため）
 */
export type GameEvent =
  | { type: 'move' }
  | { type: 'rotate' }
  | { type: 'land' }
  | { type: 'clear'; chain: number }
  | { type: 'gameover' };

/** ゲーム全体の状態 */
export type Game = {
  board: Board;
  /** 操作中の2個組ブロック（消去・連鎖の演出中は null） */
  piece: Piece | null;
  /** 次に出てくる2個組ブロック（NEXT 表示用） */
  next: Piece;
  phase: Phase;
  /** 前回の落下からの経過時間（ミリ秒） */
  fallElapsed: number;
  /** 今のフェーズに入ってからの経過時間（ミリ秒） */
  phaseElapsed: number;
  /** ↓を押しているか（高速落下中か） */
  softDrop: boolean;
  /** いま消えかけているマス（点滅表示用） */
  clearing: Point[];
  /** 今回の連鎖が何連鎖目か（連鎖が終わると 0 に戻る） */
  chain: number;
  /** 得点 */
  score: number;
  /** このゲームで出した最大連鎖数 */
  maxChain: number;
  /** ゲームオーバーになったか */
  over: boolean;
  /** まだ音を鳴らしていない出来事の置き場（毎フレーム取り出して空にする） */
  events: GameEvent[];
};

/** 出来事を記録する（あとで main.ts が取り出して効果音を鳴らす） */
function emit(game: Game, event: GameEvent): void {
  game.events.push(event);
}

/** 溜まっている出来事を全部取り出して、置き場を空にする */
export function takeEvents(game: Game): GameEvent[] {
  const events = game.events;
  game.events = [];
  return events;
}

/** 新しいゲームを始める */
export function createGame(): Game {
  return {
    board: createBoard(),
    piece: createPiece(),
    next: createPiece(),
    phase: 'control',
    fallElapsed: 0,
    phaseElapsed: 0,
    softDrop: false,
    clearing: [],
    chain: 0,
    score: 0,
    maxChain: 0,
    over: false,
    events: [],
  };
}

/** 今のゲームを捨てて最初からやり直す（オブジェクトは使い回す） */
export function resetGame(game: Game): void {
  Object.assign(game, createGame());
}

/** そのブロックを盤面のその位置に置けるか（壁・床・他ブロックとの衝突判定） */
function canPlace(board: Board, piece: Piece): boolean {
  return getPieceCells(piece).every((cell) => isEmpty(board, cell.x, cell.y));
}

/** ブロックを dx, dy だけ動かせるなら動かす。動かせたら true */
function tryMove(game: Game, dx: number, dy: number): boolean {
  if (!game.piece) return false;
  const moved: Piece = { ...game.piece, x: game.piece.x + dx, y: game.piece.y + dy };
  if (!canPlace(game.board, moved)) return false;
  game.piece = moved;
  return true;
}

/** プレイヤーの操作を受け付けられる状態か */
function canControl(game: Game): boolean {
  return !game.over && game.phase === 'control' && game.piece !== null;
}

/** 左に1マス動かす */
export function moveLeft(game: Game): boolean {
  if (!canControl(game) || !tryMove(game, -1, 0)) return false;
  emit(game, { type: 'move' });
  return true;
}

/** 右に1マス動かす */
export function moveRight(game: Game): boolean {
  if (!canControl(game) || !tryMove(game, 1, 0)) return false;
  emit(game, { type: 'move' });
  return true;
}

/** 回転の向き。1 = 右回り（時計回り）、-1 = 左回り（反時計回り） */
export type RotateDirection = 1 | -1;

/**
 * 90度回転させる。
 * そのままだと壁や床にめり込む場合は、少しずらして回転させる（壁キック）。
 */
export function rotate(game: Game, direction: RotateDirection): boolean {
  if (!canControl(game) || !game.piece) return false;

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
      emit(game, { type: 'rotate' });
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

/** NEXT のブロックを出し、新しい NEXT を用意する。出現位置が埋まっていたらゲームオーバー */
function spawnNext(game: Game): void {
  const next = game.next;
  if (!canPlace(game.board, next)) {
    game.piece = null;
    game.over = true;
    emit(game, { type: 'gameover' });
    return;
  }

  game.piece = next;
  game.next = createPiece();
  game.phase = 'control';
  game.softDrop = false;
  game.fallElapsed = 0;
}

/** 連鎖数に応じた得点の倍率（表を超えたぶんは最後の値で頭打ち） */
function chainBonus(chain: number): number {
  return CHAIN_BONUS[Math.min(chain, CHAIN_BONUS.length) - 1];
}

/**
 * つながっているブロックを探し、あれば消去フェーズへ。
 * なければ連鎖の終わりなので、次のブロックを出す。
 */
function resolveChain(game: Game): void {
  const groups = findGroups(game.board);

  if (groups.length === 0) {
    game.chain = 0;
    spawnNext(game);
    return;
  }

  game.chain += 1;
  game.maxChain = Math.max(game.maxChain, game.chain);
  game.clearing = groups.flat();
  game.phase = 'clearing';
  game.phaseElapsed = 0;
  emit(game, { type: 'clear', chain: game.chain });
}

/** 操作中のブロックを盤面に固定し、消去・連鎖の判定に移る */
function lockPiece(game: Game): void {
  if (!game.piece) return;

  for (const cell of getPieceCells(game.piece)) {
    setCell(game.board, cell.x, cell.y, cell.color);
  }
  game.piece = null;
  game.softDrop = false;
  emit(game, { type: 'land' });

  // 横向きで着地したとき、片方だけ下に穴が空いていることがあるので、
  // 落とし切ってから消去の判定をする
  applyGravity(game.board);
  resolveChain(game);
}

/** 1段落とす。落ちられなければ着地とみなして固定する */
function stepDown(game: Game): void {
  if (tryMove(game, 0, 1)) return;
  lockPiece(game);
}

/** 操作中フェーズの進行（時間で1段ずつ落とす） */
function updateControl(game: Game, deltaMs: number): void {
  const interval = game.softDrop ? SOFT_DROP_INTERVAL_MS : FALL_INTERVAL_MS;
  game.fallElapsed += deltaMs;

  while (game.fallElapsed >= interval) {
    game.fallElapsed -= interval;
    stepDown(game);
    // 着地して別のフェーズに移ったら、そこで打ち切る
    if (game.over || game.phase !== 'control') return;
  }
}

/** 経過時間ぶんゲームを進める（ゲームループから毎フレーム呼ぶ） */
export function update(game: Game, deltaMs: number): void {
  if (game.over) return;

  switch (game.phase) {
    case 'control':
      updateControl(game, deltaMs);
      return;

    case 'clearing':
      game.phaseElapsed += deltaMs;
      if (game.phaseElapsed < CLEAR_DURATION_MS) return;
      // 点滅が終わったら得点を入れ、実際に消して、上のブロックを落とす
      game.score += game.clearing.length * SCORE_PER_BLOCK * chainBonus(game.chain);
      clearCells(game.board, game.clearing);
      game.clearing = [];
      applyGravity(game.board);
      game.phase = 'settling';
      game.phaseElapsed = 0;
      return;

    case 'settling':
      game.phaseElapsed += deltaMs;
      if (game.phaseElapsed < SETTLE_DURATION_MS) return;
      // 落ちた結果また揃っていれば次の連鎖へ、揃っていなければ次のブロック
      resolveChain(game);
      return;
  }
}

/** 消去演出の進み具合（0〜1）。点滅の描画に使う */
export function getClearProgress(game: Game): number {
  if (game.phase !== 'clearing') return 0;
  return Math.min(game.phaseElapsed / CLEAR_DURATION_MS, 1);
}
