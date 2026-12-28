import { describe, expect, it } from 'vitest';
import { mergeTemplates, normalizeLineEndings } from './mergeTemplates';
import type { PreviewEntry, TemplateEntry } from './types';

const tplNode: TemplateEntry = {
  id: 'language/node',
  name: 'Node',
  category: 'language',
  path: 'Node.gitignore',
  contentUrl: '/data/templates/language/node.txt',
  sizeBytes: 100,
  blobSha: '111',
};

const tplMac: TemplateEntry = {
  id: 'global/macos',
  name: 'macOS',
  category: 'global',
  path: 'Global/macOS.gitignore',
  contentUrl: '/data/templates/global/macos.txt',
  sizeBytes: 80,
  blobSha: '222',
};

describe('mergeTemplates', () => {
  it('normalizes CRLF and collapses consecutive blank lines', () => {
    expect(normalizeLineEndings('a\r\nb\rc')).toBe('a\nb\nc');
    const cache = new Map<string, PreviewEntry>([
      [
        'language/node',
        { status: 'ready', content: '# Logs\r\n*.log\r\n\r\n\r\nnode_modules/\r\n' },
      ],
    ]);
    const res = mergeTemplates([tplNode], cache, { dedupeLines: false });
    expect(res.content).toBe('# === Node (Node.gitignore) ===\n# Logs\n*.log\n\nnode_modules/\n');
  });

  it('deduplicates non-comment rule lines when dedupeLines is enabled', () => {
    const cache = new Map<string, PreviewEntry>([
      ['language/node', { status: 'ready', content: '# Shared\n.DS_Store\nnode_modules/\n' }],
      ['global/macos', { status: 'ready', content: '# macOS\n.DS_Store\n.AppleDouble\n' }],
    ]);
    const res = mergeTemplates([tplNode, tplMac], cache, { dedupeLines: true });
    expect(res.content).toContain('# macOS\n.AppleDouble');
    expect(res.content.match(/\.DS_Store/g)?.length).toBe(1);
  });

  it('supports partial rendering when one template fails to load', () => {
    const cache = new Map<string, PreviewEntry>([
      ['language/node', { status: 'ready', content: 'node_modules/\n' }],
      ['global/macos', { status: 'error', message: 'HTTP 404' }],
    ]);
    const res = mergeTemplates([tplNode, tplMac], cache, { dedupeLines: false });
    expect(res.hasErrors).toBe(true);
    expect(res.errorTemplates).toEqual([tplMac]);
    expect(res.content).toContain('node_modules/');
    expect(res.content).toContain('# [Error] Failed to load macOS: HTTP 404');
  });
});
