import { untrack } from 'svelte';
import { SvelteMap } from 'svelte/reactivity';
import { getTemplatesForUiCategory, searchTemplates, type UiCategoryId } from '../categories';
import { mergeTemplates } from '../mergeTemplates';
import { getPresetsForCategory, type Preset, togglePresetSelection } from '../presets';
import { TemplateContentCache } from '../templateCache';
import type { PreviewEntry, TemplateEntry } from '../types';
import { parseUrlState, serializeUrlState } from '../urlState';

export function createGitignoreStore(initialTemplates: readonly TemplateEntry[]) {
  const templates = initialTemplates;
  const byId = new Map<string, TemplateEntry>(templates.map((t) => [t.id, t]));
  const loader = new TemplateContentCache();

  let query = $state('');
  let category = $state<UiCategoryId | null>(null);
  let showAllInCategory = $state(false);
  let selectedIds = $state<string[]>([]);
  let dedupeLines = $state(false);
  let invalidTokens = $state<string[]>([]);
  let hydratedFromUrl = $state(false);

  const previewCache = new SvelteMap<string, PreviewEntry>();

  const selectedTemplates = $derived.by(() =>
    selectedIds.map((id) => byId.get(id)).filter((t): t is TemplateEntry => t !== undefined),
  );

  const isSearching = $derived(query.trim().length > 0);

  const activeCategoryGroup = $derived.by(() =>
    category === null ? null : getTemplatesForUiCategory(category, templates),
  );

  const activePresets = $derived(getPresetsForCategory(category));

  const visibleSuggestions = $derived.by(() => {
    if (isSearching) {
      return searchTemplates(query, templates);
    }
    if (activeCategoryGroup === null) {
      return templates;
    }
    return showAllInCategory ? activeCategoryGroup.all : activeCategoryGroup.featured;
  });

  const mergedPreview = $derived.by(() =>
    mergeTemplates(selectedTemplates, previewCache, { dedupeLines }),
  );

  async function loadTemplate(tpl: TemplateEntry, forceReload = false): Promise<void> {
    if (!forceReload && previewCache.get(tpl.id)?.status === 'ready') {
      return;
    }
    previewCache.set(tpl.id, { status: 'loading' });
    const entry = await loader.ensure(tpl, forceReload);
    previewCache.set(tpl.id, entry);
  }

  async function ensureSelectedLoaded(): Promise<void> {
    const targets = selectedTemplates.filter((tpl) => previewCache.get(tpl.id)?.status !== 'ready');
    if (targets.length === 0) return;
    await Promise.allSettled(targets.map((tpl) => loadTemplate(tpl)));
  }

  function hydrateFromLocation(): void {
    if (typeof window === 'undefined') return;
    const parsed = parseUrlState(window.location.search, templates);
    selectedIds = [...parsed.selectedIds];
    dedupeLines = parsed.dedupeLines;
    category = parsed.category;
    showAllInCategory = false;
    invalidTokens = [...parsed.invalidTokens];
    hydratedFromUrl = true;
    // $effect 内から呼ばれても selectedTemplates / previewCache を購読しないよう untrack する
    untrack(() => {
      void ensureSelectedLoaded();
    });
  }

  function syncLocation(): void {
    if (typeof window === 'undefined' || !hydratedFromUrl) return;
    const nextSearch = serializeUrlState({
      selectedIds,
      dedupeLines,
      category,
    });
    if (window.location.search !== nextSearch) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }

  function toggleTemplate(id: string): void {
    if (!byId.has(id)) return;
    if (selectedIds.includes(id)) {
      selectedIds = selectedIds.filter((item) => item !== id);
    } else {
      selectedIds = [...selectedIds, id];
      const tpl = byId.get(id);
      if (tpl) {
        void loadTemplate(tpl);
      }
    }
  }

  function togglePreset(preset: Preset): void {
    const next = togglePresetSelection(selectedIds, preset).filter((id) => byId.has(id));
    const added = next.filter((id) => !selectedIds.includes(id));
    selectedIds = next;
    for (const id of added) {
      const tpl = byId.get(id);
      if (tpl) {
        void loadTemplate(tpl);
      }
    }
  }

  function removeTemplate(id: string): void {
    selectedIds = selectedIds.filter((item) => item !== id);
  }

  function clearSelection(): void {
    selectedIds = [];
    invalidTokens = [];
  }

  function retryTemplate(id: string): void {
    const tpl = byId.get(id);
    if (tpl) {
      void loadTemplate(tpl, true);
    }
  }

  return {
    get templates() {
      return templates;
    },
    get query() {
      return query;
    },
    set query(v: string) {
      query = v;
    },
    get category() {
      return category;
    },
    set category(v: UiCategoryId | null) {
      category = v;
      showAllInCategory = false;
    },
    get showAllInCategory() {
      return showAllInCategory;
    },
    set showAllInCategory(v: boolean) {
      showAllInCategory = v;
    },
    get isSearching() {
      return isSearching;
    },
    get activeCategoryGroup() {
      return activeCategoryGroup;
    },
    get visibleSuggestions() {
      return visibleSuggestions;
    },
    get activePresets() {
      return activePresets;
    },
    get selectedIds() {
      return selectedIds;
    },
    get dedupeLines() {
      return dedupeLines;
    },
    set dedupeLines(v: boolean) {
      dedupeLines = v;
    },
    get invalidTokens() {
      return invalidTokens;
    },
    get selectedTemplates() {
      return selectedTemplates;
    },
    get mergedPreview() {
      return mergedPreview;
    },
    hydrateFromLocation,
    syncLocation,
    toggleTemplate,
    togglePreset,
    removeTemplate,
    clearSelection,
    retryTemplate,
  };
}
