export type TemplateCategory = 'language' | 'global' | 'community';

/** UI 用の用途別カテゴリー ID */
export type UiCategoryId =
  | 'popular'
  | 'web'
  | 'native'
  | 'backend'
  | 'os-tools'
  | 'editors'
  | 'infra'
  | 'game-embedded'
  | 'data-docs';

export interface TemplateEntry {
  /** パスベースの一意キー（例: "language/node", "global/macos", "community/racket"） */
  readonly id: string;
  /** 表示名（例: "Node", "macOS", "Astro (JavaScript)"） */
  readonly name: string;
  readonly category: TemplateCategory;
  /** github/gitignore 内の元の相対パス（例: "Global/macOS.gitignore"） */
  readonly path: string;
  /** オンデマンド取得用の同一オリジン静的 URL（例: "/data/templates/global/macos.txt"） */
  readonly contentUrl: string;
  /** mode === 120000 のシンボリックリンク解決先パス */
  readonly aliasOf?: string;
  readonly sizeBytes: number;
  readonly blobSha: string;
}

export interface TemplatesIndex {
  readonly version: string;
  readonly generatedAt: string;
  readonly sourceRepo: string;
  readonly treeSha: string;
  readonly count: number;
  readonly templates: readonly TemplateEntry[];
}

export interface SelectionState {
  readonly selectedIds: readonly string[];
  readonly dedupeLines: boolean;
  readonly category: UiCategoryId | null;
}

export interface ParsedUrlState extends SelectionState {
  readonly invalidTokens: readonly string[];
}

export type PreviewEntry =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly content: string }
  | { readonly status: 'error'; readonly message: string };
