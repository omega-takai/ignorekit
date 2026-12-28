import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getTemplatesForUiCategory, searchTemplates, UI_CATEGORIES } from './categories';
import type { TemplatesIndex } from './types';

const indexPath = path.resolve(process.cwd(), 'public/data/templates.json');
const templatesIndex = JSON.parse(fs.readFileSync(indexPath, 'utf-8')) as TemplatesIndex;
const allTemplates = templatesIndex.templates;
const allIds = new Set(allTemplates.map((t) => t.id));

describe('categories', () => {
  it('references only valid template IDs in UI_CATEGORIES', () => {
    const missing: string[] = [];
    for (const cat of UI_CATEGORIES) {
      for (const id of [...cat.featuredIds, ...cat.extraIds]) {
        if (!allIds.has(id)) {
          missing.push(`${cat.id}: ${id}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('assigns every template in templates.json to at least one non-popular category', () => {
    const covered = new Set<string>();
    for (const cat of UI_CATEGORIES) {
      if (cat.id === 'popular') continue;
      const group = getTemplatesForUiCategory(cat.id, allTemplates);
      for (const tpl of group.all) {
        covered.add(tpl.id);
      }
    }
    const uncovered = allTemplates.filter((t) => !covered.has(t.id)).map((t) => t.id);
    expect(uncovered).toEqual([]);
  });

  it('keeps popular curated with no rest and avoids duplicates within each category', () => {
    const popular = getTemplatesForUiCategory('popular', allTemplates);
    expect(popular.featured.length).toBeGreaterThan(0);
    expect(popular.rest).toEqual([]);
    expect(popular.all).toEqual(popular.featured);

    for (const cat of UI_CATEGORIES) {
      const group = getTemplatesForUiCategory(cat.id, allTemplates);
      const ids = group.all.map((t) => t.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('ranks exact matches first and supports category keyword search', () => {
    const nodeHits = searchTemplates('node', allTemplates);
    expect(nodeHits[0]?.id).toBe('language/node');

    const vscodeHits = searchTemplates('vscode', allTemplates);
    expect(vscodeHits.some((t) => t.id === 'global/visualstudiocode')).toBe(true);

    const nativeHits = searchTemplates('ネイティブ', allTemplates);
    expect(nativeHits.some((t) => t.id === 'language/swift')).toBe(true);
    expect(nativeHits.some((t) => t.id === 'language/flutter')).toBe(true);

    const webHits = searchTemplates('ウェブ', allTemplates);
    expect(webHits.some((t) => t.id === 'language/nextjs')).toBe(true);
  });
});
