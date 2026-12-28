import { describe, expect, it } from 'vitest';
import type { TemplateEntry } from './types';
import { parseUrlState, serializeUrlState } from './urlState';

const catalog: TemplateEntry[] = [
  {
    id: 'language/node',
    name: 'Node',
    category: 'language',
    path: 'Node.gitignore',
    contentUrl: '/data/templates/language/node.txt',
    sizeBytes: 100,
    blobSha: '1',
  },
  {
    id: 'global/macos',
    name: 'macOS',
    category: 'global',
    path: 'Global/macOS.gitignore',
    contentUrl: '/data/templates/global/macos.txt',
    sizeBytes: 80,
    blobSha: '2',
  },
  {
    id: 'language/racket',
    name: 'Racket',
    category: 'language',
    path: 'Racket.gitignore',
    contentUrl: '/data/templates/language/racket.txt',
    sizeBytes: 60,
    blobSha: '3',
  },
  {
    id: 'community/racket',
    name: 'Racket',
    category: 'community',
    path: 'community/Racket.gitignore',
    contentUrl: '/data/templates/community/racket.txt',
    sizeBytes: 70,
    blobSha: '4',
  },
];

describe('urlState', () => {
  it('resolves case-insensitive names, deduplicates, and collects invalid tokens', () => {
    const parsed = parseUrlState('?t=node,MACOS,Node,NonExistent&dedupe=1', catalog);
    expect(parsed.selectedIds).toEqual(['language/node', 'global/macos']);
    expect(parsed.invalidTokens).toEqual(['NonExistent']);
    expect(parsed.dedupeLines).toBe(true);
    expect(parsed.category).toBeNull();
  });

  it('restores a valid category and falls back to no category on invalid values', () => {
    expect(parseUrlState('?cat=web', catalog).category).toBe('web');
    expect(parseUrlState('?cat=native', catalog).category).toBe('native');
    expect(parseUrlState('?cat=invalid', catalog).category).toBeNull();
    expect(parseUrlState('', catalog).category).toBeNull();
    expect(parseUrlState('?cat=popular', catalog).category).toBe('popular');
  });

  it('prefers language over community on short-name collision', () => {
    const parsed = parseUrlState('?t=racket,community/racket', catalog);
    expect(parsed.selectedIds).toEqual(['language/racket', 'community/racket']);
  });

  it('serializes minimal canonical query strings', () => {
    expect(
      serializeUrlState({
        selectedIds: ['language/node', 'global/macos'],
        dedupeLines: false,
        category: null,
      }),
    ).toBe('?t=language%2Fnode%2Cglobal%2Fmacos');

    expect(
      serializeUrlState({
        selectedIds: ['language/node'],
        dedupeLines: true,
        category: null,
      }),
    ).toBe('?t=language%2Fnode&dedupe=1');

    expect(
      serializeUrlState({
        selectedIds: ['language/node'],
        dedupeLines: false,
        category: 'web',
      }),
    ).toBe('?t=language%2Fnode&cat=web');

    expect(
      serializeUrlState({
        selectedIds: [],
        dedupeLines: false,
        category: 'native',
      }),
    ).toBe('?cat=native');

    expect(
      serializeUrlState({
        selectedIds: [],
        dedupeLines: false,
        category: 'popular',
      }),
    ).toBe('?cat=popular');

    expect(
      serializeUrlState({
        selectedIds: [],
        dedupeLines: false,
        category: null,
      }),
    ).toBe('');
  });
});
