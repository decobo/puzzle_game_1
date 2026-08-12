import { defineConfig } from 'vite';

/**
 * GitHub Pages は https://<ユーザー名>.github.io/<リポジトリ名>/ で配信される。
 * その場合アセットの参照先もサブディレクトリ配下になるため、base を合わせる。
 *
 * ローカルの開発サーバーは今まで通り http://localhost:5173/ で開きたいので、
 * base を付けるのはビルドとプレビューのときだけ。
 * （preview も command は 'serve' なので、isPreview で区別する）
 */
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/puzzle_game_1/' : '/',
}));
