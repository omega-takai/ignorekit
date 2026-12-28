<script lang="ts">
import { onMount, tick, untrack } from 'svelte';
import { UI_CATEGORIES } from '../lib/categories';
import { copyTextWithFallback } from '../lib/clipboard';
import { isPresetFullySelected } from '../lib/presets';
import { createGitignoreStore } from '../lib/state/gitignoreStore.svelte';
import type { TemplatesIndex } from '../lib/types';

interface Props {
  index: TemplatesIndex;
}

let { index }: Props = $props();

const store = createGitignoreStore(untrack(() => index.templates));

let activeIndex = $state(0);
let statusMessage = $state('');
let lastCompositionEndAt = $state<number | null>(null);
let searchInputEl = $state<HTMLInputElement | null>(null);
let previewPreEl = $state<HTMLElement | null>(null);

function isSelected(id: string): boolean {
  return store.selectedIds.includes(id);
}

const hasSelection = $derived(store.selectedTemplates.length > 0);
const activeCategoryLabel = $derived(
  UI_CATEGORIES.find((cat) => cat.id === store.category)?.label ?? null,
);
const listSummaryLabel = $derived.by(() => {
  if (store.isSearching) {
    return `検索結果（${store.visibleSuggestions.length}件）`;
  }
  if (activeCategoryLabel && store.activeCategoryGroup) {
    return `${activeCategoryLabel}（${store.visibleSuggestions.length} / ${store.activeCategoryGroup.all.length}件）`;
  }
  return `すべて（${store.visibleSuggestions.length}件）`;
});

onMount(() => {
  store.hydrateFromLocation();
  const onPopState = () => store.hydrateFromLocation();
  const onGlobalKeyDown = (e: KeyboardEvent) => {
    if (
      e.key === '/' &&
      document.activeElement?.tagName !== 'INPUT' &&
      document.activeElement?.tagName !== 'TEXTAREA'
    ) {
      e.preventDefault();
      searchInputEl?.focus();
    }
  };
  window.addEventListener('popstate', onPopState);
  window.addEventListener('keydown', onGlobalKeyDown);
  return () => {
    window.removeEventListener('popstate', onPopState);
    window.removeEventListener('keydown', onGlobalKeyDown);
  };
});

$effect(() => {
  store.selectedIds;
  store.dedupeLines;
  store.category;
  store.syncLocation();
});

$effect(() => {
  if (activeIndex >= store.visibleSuggestions.length) {
    activeIndex = 0;
  }
});

function showNotice(msg: string) {
  statusMessage = msg;
  setTimeout(() => {
    if (statusMessage === msg) {
      statusMessage = '';
    }
  }, 3200);
}

function handleCompositionEnd(e: CompositionEvent) {
  lastCompositionEndAt = e.timeStamp;
}

function scrollActiveIntoView() {
  void tick().then(() => {
    document
      .querySelector(`[data-suggest-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  });
}

function handleSearchKeyDown(e: KeyboardEvent) {
  const list = store.visibleSuggestions;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (list.length > 0) activeIndex = (activeIndex + 1) % list.length;
    scrollActiveIntoView();
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    if (list.length > 0) activeIndex = (activeIndex - 1 + list.length) % list.length;
    scrollActiveIntoView();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (e.isComposing) return;
    if (lastCompositionEndAt !== null && Math.abs(e.timeStamp - lastCompositionEndAt) < 50) {
      return;
    }
    const target = list[activeIndex];
    if (target) store.toggleTemplate(target.id);
  } else if (e.key === 'Escape') {
    store.query = '';
    activeIndex = 0;
  }
}

function handleClearQuery() {
  store.query = '';
  activeIndex = 0;
  searchInputEl?.focus();
}

async function handleCopyPreview() {
  if (!store.mergedPreview.content) return;
  const result = await copyTextWithFallback(store.mergedPreview.content, previewPreEl);
  showNotice(result.ok ? '.gitignore プレビューをコピーしました' : result.message);
}

async function handleCopyShareUrl() {
  const result = await copyTextWithFallback(window.location.href);
  showNotice(result.ok ? '共有URLをコピーしました' : result.message);
}

function handleDownload() {
  if (!store.mergedPreview.content) return;
  const blob = new Blob([store.mergedPreview.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = '.gitignore';
  a.click();
  URL.revokeObjectURL(url);
  showNotice('.gitignore をダウンロードしました');
}
</script>

<div class="workspace">
  {#if store.invalidTokens.length > 0}
    <div class="banner banner-warn" role="alert">
      URL に見つからないテンプレートが含まれていました:
      <strong>{store.invalidTokens.join(', ')}</strong>
    </div>
  {/if}

  <div class="sr-only" aria-live="polite">{statusMessage}</div>
  {#if statusMessage}
    <div class="toast" role="status">{statusMessage}</div>
  {/if}

  <section class="search-stage" aria-label="テンプレート検索と選択">
    <h1 class="headline">あなたのための gitignore を作りましょう</h1>

    <div class="search-box">
      <svg
        class="search-icon"
        viewBox="0 0 24 24"
        width="20"
        height="20"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="11" cy="11" r="7"></circle>
        <path d="m20 20-3.5-3.5"></path>
      </svg>
      <label class="sr-only" for="template-search">テンプレートを検索</label>
      <input
        id="template-search"
        bind:this={searchInputEl}
        type="search"
        placeholder="Node, macOS, VSCode, ネイティブ などを検索..."
        bind:value={store.query}
        oncompositionend={handleCompositionEnd}
        onkeydown={handleSearchKeyDown}
        autocomplete="off"
        spellcheck="false"
      />
      {#if store.isSearching}
        <button
          type="button"
          class="clear-query"
          aria-label="検索をクリア"
          onclick={handleClearQuery}
        >
          ×
        </button>
      {/if}
    </div>

    <!-- フィルタリングセクション（固定・スクロールしない） -->
    <div class="filter-section" aria-label="絞り込みと定番セット">
      <div
        class={['filter-row', 'category-tabs', { 'is-hidden': store.isSearching }]}
        role="group"
        aria-label="用途別カテゴリー"
        inert={store.isSearching}
      >
        {#each UI_CATEGORIES as cat (cat.id)}
          <button
            type="button"
            class={['cat-tab', { active: store.category === cat.id }]}
            aria-pressed={store.category === cat.id}
            onclick={() => (store.category = store.category === cat.id ? null : cat.id)}
          >
            {cat.label}
          </button>
        {/each}
      </div>

      <div
        class={[
          'filter-row',
          'preset-row',
          { 'is-hidden': store.isSearching || store.activePresets.length === 0 },
        ]}
        role="group"
        aria-label="定番セット"
        inert={store.isSearching || store.activePresets.length === 0}
      >
        <span class="filter-label">定番セット</span>
        {#each store.activePresets as preset (preset.id)}
          <button
            type="button"
            class={[
              'preset-btn',
              { selected: isPresetFullySelected(store.selectedIds, preset) },
            ]}
            aria-pressed={isPresetFullySelected(store.selectedIds, preset)}
            title={preset.description}
            onclick={() => store.togglePreset(preset)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    </div>

    <!-- 候補ヘッダー（固定）＋ 候補チップ一覧（ここだけスクロール） -->
    <div class="suggest-section">
      <div class="suggest-bar">
        <p class="search-meta">{listSummaryLabel}</p>
        {#if !store.isSearching && (store.activeCategoryGroup?.rest.length ?? 0) > 0}
          <button
            type="button"
            class="toggle-more"
            onclick={() => (store.showAllInCategory = !store.showAllInCategory)}
          >
            {store.showAllInCategory
              ? '定番のみに戻す'
              : `すべて見る（+${store.activeCategoryGroup?.rest.length ?? 0}件）`}
          </button>
        {/if}
      </div>

      <div class="suggest-panel" role="group" aria-label="テンプレート候補">
        {#if store.visibleSuggestions.length === 0}
          <p class="empty">一致するテンプレートがありません。</p>
        {:else}
          <div class="suggest-grid">
            {#each store.visibleSuggestions as tpl, idx (tpl.id)}
              <button
                type="button"
                data-suggest-index={idx}
                class={[
                  'suggest-chip',
                  {
                    'with-path': store.isSearching,
                    selected: isSelected(tpl.id),
                    focused: idx === activeIndex,
                  },
                ]}
                aria-pressed={isSelected(tpl.id)}
                onclick={() => store.toggleTemplate(tpl.id)}
                onmouseenter={() => (activeIndex = idx)}
              >
                <span class="chip-mark" aria-hidden="true">
                  {isSelected(tpl.id) ? '✓' : '+'}
                </span>
                <span class="chip-label">{tpl.name}</span>
                {#if store.isSearching}
                  <span class="chip-path">{tpl.path}</span>
                {/if}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    </div>
  </section>

  {#if hasSelection}
    <section class="result-stage" aria-label="選択中のテンプレートと結合プレビュー">
      <div class="selected-bar" aria-label="選択中のテンプレート">
        {#each store.selectedTemplates as tpl (tpl.id)}
          <span class="selected-chip">
            {tpl.name}
            <button
              type="button"
              class="chip-remove"
              aria-label={`${tpl.name} を削除`}
              onclick={() => store.removeTemplate(tpl.id)}
            >
              ×
            </button>
          </span>
        {/each}
        <button type="button" class="btn-ghost" onclick={() => store.clearSelection()}>
          すべて解除
        </button>
      </div>

      <div class="preview-panel">
        <div class="preview-head">
          <h2>.gitignore プレビュー</h2>
          <div class="preview-actions">
            <label class="checkbox">
              <input type="checkbox" bind:checked={store.dedupeLines} />
              <span>重複行を除去</span>
            </label>
            <button
              type="button"
              class="btn-secondary"
              disabled={!hasSelection}
              onclick={handleCopyShareUrl}
            >
              共有URL
            </button>
            <button
              type="button"
              class="btn-secondary"
              disabled={!store.mergedPreview.content}
              onclick={handleCopyPreview}
            >
              コピー
            </button>
            <button
              type="button"
              class="btn-primary"
              disabled={!store.mergedPreview.content}
              onclick={handleDownload}
            >
              ダウンロード
            </button>
          </div>
        </div>

        {#if store.mergedPreview.errorTemplates.length > 0}
          <div class="banner banner-err" role="alert">
            一部のテンプレート読み込みに失敗しました:
            {#each store.mergedPreview.errorTemplates as errTpl (errTpl.id)}
              <button
                type="button"
                class="btn-retry"
                onclick={() => store.retryTemplate(errTpl.id)}
              >
                {errTpl.name} を再試行
              </button>
            {/each}
          </div>
        {/if}

        <pre class="preview" bind:this={previewPreEl}><code>{store.mergedPreview.content}</code></pre>
      </div>
    </section>
  {/if}
</div>

<style>
  .workspace {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 1.75rem;
    /* 入力欄の位置を固定し、候補の数や選択状態で動かないようにする */
    padding: clamp(2rem, 14vh, 7rem) 0 2rem;
  }

  .search-stage {
    width: 100%;
    max-width: 760px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.25rem;
  }

  .headline {
    margin: 0;
    text-align: center;
    font-size: clamp(1.55rem, 3.8vw, 2.3rem);
    font-weight: 700;
    letter-spacing: -0.02em;
    line-height: 1.3;
    color: var(--text);
  }

  .search-box {
    position: relative;
    width: 100%;
    max-width: 640px;
    display: flex;
    align-items: center;
  }

  .search-icon {
    position: absolute;
    left: 1.2rem;
    color: var(--muted);
    pointer-events: none;
  }

  .search-box input {
    width: 100%;
    padding: 0.95rem 2.8rem 0.95rem 3.1rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 1.02rem;
    box-shadow: 0 8px 30px rgba(0, 0, 0, 0.22);
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  .search-box input::-webkit-search-cancel-button {
    display: none;
  }

  .search-box input:focus {
    outline: none;
    border-color: var(--accent);
    box-shadow: 0 0 0 3px rgba(56, 189, 248, 0.22), 0 10px 32px rgba(0, 0, 0, 0.28);
  }

  .clear-query {
    position: absolute;
    right: 0.85rem;
    width: 1.9rem;
    height: 1.9rem;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--muted);
    font-size: 1.25rem;
    line-height: 1;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .clear-query:hover {
    background: var(--surface-soft);
    color: var(--text);
  }

  /* フィルタリングセクション（カテゴリー・定番セット）: スクロールさせない */
  .filter-section {
    width: 100%;
    max-width: 760px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.7rem;
  }

  .filter-row {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
  }

  .filter-row.is-hidden {
    visibility: hidden;
  }

  .filter-label {
    font-size: 0.78rem;
    color: var(--muted);
    margin-right: 0.15rem;
  }

  .cat-tab {
    border: 1px solid transparent;
    background: transparent;
    color: var(--muted);
    padding: 0.38rem 0.85rem;
    border-radius: 999px;
    cursor: pointer;
    font-size: 0.86rem;
    font-weight: 500;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
  }

  .cat-tab:hover {
    color: var(--text);
    background: var(--surface-soft);
  }

  .cat-tab.active {
    background: var(--surface);
    border-color: var(--border);
    color: var(--accent);
    font-weight: 600;
  }

  .preset-row {
    min-height: 2.15rem;
  }

  .preset-btn {
    padding: 0.35rem 0.9rem;
    border-radius: 999px;
    border: 1px dashed #334155;
    background: transparent;
    color: var(--accent);
    font-size: 0.84rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease;
  }

  .preset-btn:hover {
    background: var(--surface-soft);
    border-color: var(--accent);
  }

  .preset-btn.selected {
    background: var(--chip-bg);
    border: 1px solid var(--accent);
    color: #e0f2fe;
  }

  /* 候補セクション: ヘッダー固定＋下パネル内のみスクロール（画面幅いっぱい・高さ固定） */
  .suggest-section {
    width: 100vw;
    max-width: 100vw;
    display: flex;
    flex-direction: column;
    background: #0d1426;
    border-block: 1px solid #1e293b99;
  }

  .suggest-bar {
    width: 100%;
    height: 2.75rem;
    padding: 0 1.5rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    border-bottom: 1px solid #1e293b66;
  }

  .suggest-panel {
    width: 100%;
    height: clamp(13rem, 34vh, 22rem);
    overflow-y: auto;
    scrollbar-width: none;
    padding: 1rem 1.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
  }

  .suggest-panel::-webkit-scrollbar {
    display: none;
  }

  .search-meta {
    margin: 0;
    font-size: 0.84rem;
    color: var(--muted);
  }

  .suggest-grid {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }

  .suggest-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.42rem 0.88rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.88rem;
    cursor: pointer;
    transition: background 0.12s ease, border-color 0.12s ease, transform 0.12s ease;
  }

  .suggest-chip:hover,
  .suggest-chip.focused {
    background: var(--surface-soft);
    border-color: #334155;
  }

  .suggest-chip.selected {
    background: var(--chip-bg);
    border-color: var(--accent);
    color: #e0f2fe;
  }

  .chip-mark {
    color: var(--accent);
    font-weight: 700;
    font-size: 0.88rem;
    line-height: 1;
  }

  .suggest-chip.with-path {
    gap: 0.45rem;
  }

  .chip-label {
    font-weight: 500;
  }

  .chip-path {
    font-family: var(--mono);
    font-size: 0.75rem;
    color: var(--muted);
  }

  .toggle-more {
    border: none;
    background: transparent;
    color: var(--muted);
    font-size: 0.84rem;
    cursor: pointer;
    padding: 0.25rem 0.65rem;
    border-radius: 6px;
  }

  .toggle-more:hover {
    color: var(--text);
    text-decoration: underline;
  }

  .result-stage {
    width: 100%;
    max-width: 820px;
    display: grid;
    gap: 0.9rem;
    padding-top: 0.5rem;
    border-top: 1px solid #1e293b99;
  }

  .selected-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
    padding-top: 0.4rem;
  }

  .selected-chip {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.28rem 0.65rem;
    border-radius: 999px;
    background: var(--chip-bg);
    border: 1px solid var(--accent);
    font-size: 0.85rem;
    color: #e0f2fe;
  }

  .chip-remove {
    background: none;
    border: none;
    color: var(--text);
    cursor: pointer;
    font-size: 1rem;
    line-height: 1;
    padding: 0 0.1rem;
  }

  .preview-panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 14px;
    padding: 1.1rem;
    display: grid;
    gap: 0.85rem;
  }

  .preview-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .preview-head h2 {
    margin: 0;
    font-size: 0.98rem;
  }

  .preview-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.55rem;
  }

  .checkbox {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-size: 0.85rem;
    color: var(--muted);
    cursor: pointer;
    margin-right: 0.25rem;
  }

  .preview {
    margin: 0;
    padding: 1rem;
    border-radius: 10px;
    border: 1px solid var(--border);
    background: #020617;
    color: #e2e8f0;
    font-family: var(--mono);
    font-size: 0.84rem;
    line-height: 1.5;
    max-height: 420px;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-width: none;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .preview::-webkit-scrollbar {
    display: none;
  }

  .btn-primary,
  .btn-secondary,
  .btn-ghost,
  .btn-retry {
    border-radius: 8px;
    padding: 0.42rem 0.82rem;
    font-size: 0.84rem;
    cursor: pointer;
    border: 1px solid transparent;
    white-space: nowrap;
  }

  .btn-primary {
    background: var(--accent);
    color: #031525;
    font-weight: 600;
  }

  .btn-secondary {
    background: var(--bg);
    border-color: var(--border);
    color: var(--text);
  }

  .btn-ghost {
    background: transparent;
    color: var(--muted);
  }

  .btn-ghost:hover {
    color: var(--text);
  }

  .btn-retry {
    background: #7f1d1d;
    color: #fecaca;
    margin-left: 0.5rem;
  }

  button:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .banner {
    width: 100%;
    max-width: 760px;
    padding: 0.75rem 1rem;
    border-radius: 10px;
    font-size: 0.88rem;
  }

  .banner-warn {
    background: #451a03;
    border: 1px solid #f59e0b;
    color: #fde68a;
  }

  .banner-err {
    background: #450a0a;
    border: 1px solid #ef4444;
    color: #fecaca;
  }

  .empty {
    margin: 0.5rem 0;
    color: var(--muted);
    font-size: 0.92rem;
  }

  .toast {
    position: fixed;
    right: 1.25rem;
    bottom: 1.25rem;
    background: #0c4a6e;
    color: #f8fafc;
    border: 1px solid var(--accent);
    padding: 0.65rem 1rem;
    border-radius: 10px;
    font-size: 0.88rem;
    z-index: 50;
  }

  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    border: 0;
  }
</style>
