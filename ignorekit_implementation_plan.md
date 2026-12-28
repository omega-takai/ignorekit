# IgnoreKit 実装・設計・CI/CD・検証計画書 (`ignorekit_implementation_plan.md`)

作成日: 2026-12-28
対象リポジトリ構成: `./IgnoreKit`

---

## 1. プロジェクト概要とアーキテクチャ決定（Phase 1〜2 統合結果）

公式 `github/gitignore` テンプレートを Web 上で検索・選択・結合プレビュー・コピー・ダウンロード・URL 共有できる、**ランタイム外部 API 依存ゼロ・運用コスト 0 円**の静的 Web アプリケーションです。

### 確定した技術スタックと責務分割

| レイヤ           | 技術                                                | 責務・採用理由                                                                                              |
| ---------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| ランタイム固定   | `mise` (`node = "26"`, `pnpm = "10"`)               | Corepack 非依存でローカルと GitHub Actions CI の環境を完全一致                                              |
| 静的シェル / SSG | Astro (`output: 'static'`)                          | 静的 HTML 生成、SEO メタ・OGP・JSON-LD 出力、`/`・`/about/`・`/404` 配信                                    |
| 対話 UI          | Svelte 5 (Runes)                                    | `$state` / `$derived` / `$effect` + `SvelteMap` による最小バンドル UI                                       |
| 静的配信         | Cloudflare Workers Static Assets (`wrangler.jsonc`) | `main` なし・`run_worker_first` なしの純静的配信（無料枠でリクエスト無制限・20,000 ファイル / 25 MiB 上限） |
| 品質ゲート       | TypeScript strict / Biome / Vitest / `astro check`  | 純粋 TS ロジックの単体テスト、型検証、Lint、ビルド・Wrangler dry-run 検証                                   |

### Phase 2 統合時の主な設計判断（採用・不採用）

1. **Worker スクリプト (`main`)・`@astrojs/cloudflare` アダプタの不採用（YAGNI 削減）**
   - `wrangler.jsonc` に `assets.directory: "./dist"` のみを定義する純静的配信に一本化。Worker 実行枠（100,000 req/日）を消費せず無料枠で安全運用できる。
2. **インデックスと本文の分離配信（`templates.json` + `/data/templates/<id>.txt`）**
   - 初期ロードは軽量メタデータ `public/data/templates.json` のみとし、選択時のみ同一オリジンの個別 `.txt` ファイルをオンデマンド `fetch`＋インメモリキャッシュ（`SvelteMap` + `inflight` Promise 重複抑止）。
   - 拡張子を `.gitignore` ではなく `.txt` とすることで、静的ホスティングや Git での誤認識を防止。
3. **`github/gitignore` の実構造（全 317 件）に基づく衝突・シンボリックリンク解決**
   - `github/gitignore` の実ツリー構造（`language` 164 / `Global/` 76 / `community/` 77）には同名衝突（`coldbox`, `racket`）とシンボリックリンク 3 件（`Clojure` → `Leiningen`, `Fortran` → `C++`, `Global/Octave` → `MATLAB`）が存在。
   - パスベースの一意キー `id`（例: `language/node`, `global/macos`, `community/racket`）により、同名衝突を安全に区別。
4. **重複行除去（`dedupeLines`）の既定オフ**
   - 否定パターン（`!pattern`）の文脈依存順序を壊さないため既定は `false` とし、ユーザーが任意で有効化できるトグルを提供。

---

## 2. ディレクトリ構成

```text
ignorekit/
├── mise.toml                             # Node 26 / pnpm 10 固定
├── package.json                          # 依存関係・verify スクリプト
├── astro.config.mjs                      # output: 'static', site, @astrojs/svelte
├── svelte.config.js                      # vitePreprocess()
├── tsconfig.json                         # astro/tsconfigs/strict + noUncheckedIndexedAccess
├── wrangler.jsonc                        # Workers Static Assets (main なし, 404-page)
├── biome.json                            # Lint / Format 最小設定
├── vitest.config.ts                      # Vitest 設定
├── NOTICE                                # CC0-1.0 帰属表記
├── README.md                             # クイックスタート
├── ignorekit_implementation_plan.md   # 本計画書
├── public/
│   ├── _headers                          # Cache-Control (! 上書き) + セキュリティヘッダ
│   ├── ogp.png                           # 1200x630 静的 OGP 画像
│   ├── favicon.svg                       # SVG ファビコン
│   ├── robots.txt                        # クローラ設定
│   └── data/
│       ├── templates.json                # 検索用軽量インデックス（シード同梱）
│       └── templates/**/*.txt            # オンデマンド取得用テンプレート本文
├── scripts/
│   └── sync-templates.ts                 # GitHub Trees API 差分同期・symlink 解決
├── src/
│   ├── layouts/
│   │   └── BaseLayout.astro              # 共通シェル・SEO Meta・OGP・Twitter Card・JSON-LD
│   ├── pages/
│   │   ├── index.astro                   # Builder 本体 + WebApplication JSON-LD
│   │   ├── about.astro                   # About 画面 + AboutPage / BreadcrumbList JSON-LD
│   │   └── 404.astro                     # カスタム 404 (noindex)
│   ├── components/
│   │   └── GeneratorApp.svelte           # 検索・絞り込み・チップ・結合プレビュー（2パネル構成）
│   └── lib/
│       ├── types.ts                      # 厳格なデータ・状態・キャッシュ型契約
│       ├── mergeTemplates.ts             # 結合・LF 正規化・重複除去・部分エラー表示
│       ├── urlState.ts                   # URL クエリ双方向同期（t / dedupe）・ホワイトリスト検証
│       ├── clipboard.ts                  # Clipboard API + テキスト自動選択フォールバック
│       ├── templateCache.ts              # メモリキャッシュ + in-flight 重複 fetch 防止
│       ├── state/
│       │   └── gitignoreStore.svelte.ts  # Svelte 5 Runes ストア
│       └── *.test.ts                     # Vitest 単体テスト 3 ファイル
└── .github/workflows/
    ├── ci.yml                            # PR / main push 品質ゲート
    ├── sync-templates.yml                # 週次 github/gitignore 同期 PR 作成
    └── deploy.yml                        # main push 時の Workers Static Assets デプロイ
```

---

## 3. SEO・メタデータ・About 画面・配信ヘッダ設計

### 3.1 ページ別 SEO / JSON-LD

- **`/` (`src/pages/index.astro`)**
  - `canonical`, `title`, `description`, `og:type="website"`, `og:image` (`/ogp.png`, `1200x630`), `twitter:card="summary_large_image"`
  - JSON-LD: `schema.org/WebApplication`（`applicationCategory: "DeveloperApplication"`, `operatingSystem: "All"`, `isAccessibleForFree: true`, `offers.price: 0`）
- **`/about/` (`src/pages/about.astro`)**
  - ツール概要、主な特徴、`github/gitignore` の 3 カテゴリ分類と同期仕組み、ゼロ外部 API / プライバシー方針、CC0-1.0 表記を掲載
  - JSON-LD: `schema.org/AboutPage` + `schema.org/BreadcrumbList`（`Builder` → `About`）
- **`/404` (`src/pages/404.astro`)**
  - `<meta name="robots" content="noindex, nofollow" />` を付与

### 3.2 `public/_headers` キャッシュ・セキュリティ設計

Cloudflare Workers Static Assets では複数ルールに一致するヘッダがカンマ連結されるため、パス固有ルールでは必ず `! Cache-Control`（`!` の後に半角スペース）で解除してから再設定しています。

- `/*`: `Cache-Control: public, max-age=0, must-revalidate` + `X-Content-Type-Options: nosniff` + `X-Frame-Options: DENY` + `Referrer-Policy` + `Permissions-Policy` + `Content-Security-Policy`
- `/_astro/*`: `! Cache-Control` → `public, max-age=31536000, immutable`
- `/data/templates.json`: `! Cache-Control` → `public, max-age=3600, stale-while-revalidate=86400`
- `/data/templates/*`, `/ogp.png`: `! Cache-Control` → `public, max-age=86400, stale-while-revalidate=604800`

---

## 4. テンプレート同期パイプライン (`scripts/sync-templates.ts`)

1. `GET https://api.github.com/repos/github/gitignore/git/trees/main?recursive=1` を `GITHUB_TOKEN` 付きで取得（`truncated: true` 時は異常停止）。
2. `public/data/templates.json` の `treeSha` と比較し、一致時はスキップ。差分がある `blobSha` のみ同時 8 並列制限付きで `raw.githubusercontent.com` から取得（`403`/`429`/`5xx` は `retry-after` / `x-ratelimit-reset` / 指数バックオフで最大 3 回リトライ）。
3. `..` を含む不正パスや 512 KiB 超の異常ファイルを拒否。`mode === '120000'`（シンボリックリンク）は最大深さ 3 でリンク先本文を解決し `aliasOf` を記録。
4. `public/data/templates.json` と `public/data/templates/<id>.txt` を出力。

---

## 5. ローカルセットアップ・検証手順

ZIP を展開後、`ignorekit/` ディレクトリで以下を実行してください。

```bash
cd IgnoreKit

# 1. mise で Node 26 と pnpm 10 を導入
mise install

# 2. 依存関係インストール
pnpm install

# 3. (任意) github/gitignore 全 317 件を最新同期（未実行でもシード 18 件で動作）
pnpm run sync:templates

# 4. 品質・ビルド・配信設定の一括検証
pnpm exec astro check
pnpm run lint
pnpm test
pnpm run build
npx wrangler deploy --dry-run
```

### 本番デプロイ時の確認事項

- GitHub Actions `deploy.yml` を利用する場合、リポジトリに以下を設定してください：
  - Secrets: `CLOUDFLARE_API_TOKEN`（Workers Scripts 編集の最小権限）、`CLOUDFLARE_ACCOUNT_ID`
  - Variables: `SITE_URL`（本番ドメイン、例: `https://your-domain.example` — `canonical` と `og:url` / `og:image` に反映）
- プレビュー URL（`*.workers.dev`）の重複インデックスを防ぐ場合は、`public/_headers` に `X-Robots-Tag: noindex` ルールを追加してください。
