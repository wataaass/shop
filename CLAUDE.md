# CLAUDE.md

@DECISIONS.md

## 確認コマンド

`npm run check` で整形（Prettier）・lint（ESLint）・型チェック・テスト（Vitest）をまとめて実行する。整形だけ直すときは `npm run format`。

## 構成

- `src/lib/providers/`: 各サイトの API の URL 組み立てとレスポンスの変換（純粋関数。`tests/` でテスト）
- `src/lib/search.ts`: 複数サイトの結果をまとめる。キーがなければサンプルを返す
- `src/lib/compare.ts` / `src/lib/ai/engine.ts`: AI 比較のプロンプト・出力の読み取り / WebLLM の呼び出し

@AGENTS.md
