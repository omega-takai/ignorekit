import { isUiCategoryId } from './categories';
import type { ParsedUrlState, SelectionState, TemplateEntry, UiCategoryId } from './types';

const CATEGORY_PRIORITY: Record<TemplateEntry['category'], number> = {
  language: 0,
  global: 1,
  community: 2,
};

export function parseBoolFlag(value: string | null): boolean {
  return value === '1' || value === 'true';
}

export function parseCategory(value: string | null): UiCategoryId | null {
  return value !== null && isUiCategoryId(value) ? value : null;
}

function buildLookupMap(templates: readonly TemplateEntry[]): {
  byId: Map<string, TemplateEntry>;
  byShortName: Map<string, TemplateEntry>;
} {
  const byId = new Map<string, TemplateEntry>();
  const byShortName = new Map<string, TemplateEntry>();

  const sorted = [...templates].sort(
    (a, b) => CATEGORY_PRIORITY[a.category] - CATEGORY_PRIORITY[b.category],
  );

  for (const tpl of sorted) {
    byId.set(tpl.id.toLowerCase(), tpl);
    const nameKey = tpl.name.toLowerCase();
    if (!byShortName.has(nameKey)) {
      byShortName.set(nameKey, tpl);
    }
    const baseNameKey = tpl.path
      .split('/')
      .pop()
      ?.replace(/\.gitignore$/i, '')
      .toLowerCase();
    if (baseNameKey && !byShortName.has(baseNameKey)) {
      byShortName.set(baseNameKey, tpl);
    }
  }

  return { byId, byShortName };
}

export function parseUrlState(search: string, templates: readonly TemplateEntry[]): ParsedUrlState {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const rawList = params.get('t') ?? params.get('templates') ?? '';
  const { byId, byShortName } = buildLookupMap(templates);

  const selectedIds: string[] = [];
  const seenIds = new Set<string>();
  const invalidTokens: string[] = [];

  if (rawList.trim().length > 0) {
    const tokens = rawList
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    for (const token of tokens) {
      const normalized = token.toLowerCase();
      const matched = byId.get(normalized) ?? byShortName.get(normalized);
      if (!matched) {
        if (!invalidTokens.includes(token)) {
          invalidTokens.push(token);
        }
        continue;
      }
      if (!seenIds.has(matched.id)) {
        seenIds.add(matched.id);
        selectedIds.push(matched.id);
      }
    }
  }

  return {
    selectedIds,
    dedupeLines: parseBoolFlag(params.get('dedupe')),
    category: parseCategory(params.get('cat')),
    invalidTokens,
  };
}

export function serializeUrlState(state: SelectionState): string {
  const params = new URLSearchParams();
  if (state.selectedIds.length > 0) {
    params.set('t', state.selectedIds.join(','));
  }
  if (state.category !== null) {
    params.set('cat', state.category);
  }
  if (state.dedupeLines) {
    params.set('dedupe', '1');
  }
  const query = params.toString();
  return query.length > 0 ? `?${query}` : '';
}
