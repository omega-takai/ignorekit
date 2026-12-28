import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getPresetsForCategory,
  isPresetFullySelected,
  PRESETS,
  togglePresetSelection,
} from './presets';
import type { TemplatesIndex } from './types';

const indexPath = path.resolve(process.cwd(), 'public/data/templates.json');
const templatesIndex = JSON.parse(fs.readFileSync(indexPath, 'utf-8')) as TemplatesIndex;
const allIds = new Set(templatesIndex.templates.map((t) => t.id));

const swift = PRESETS.find((p) => p.id === 'swift-app');
if (!swift) throw new Error('swift-app preset is missing');

describe('presets', () => {
  it('references only existing template IDs', () => {
    const missing = PRESETS.flatMap((p) => p.templateIds.filter((id) => !allIds.has(id)));
    expect(missing).toEqual([]);
  });

  it('shows presets in their categories, including popular', () => {
    expect(getPresetsForCategory('popular').map((p) => p.id)).toContain('swift-app');
    expect(getPresetsForCategory('native').map((p) => p.id)).toEqual(['swift-app']);
    expect(getPresetsForCategory('web').map((p) => p.id)).toEqual(['web-node', 'web-nextjs']);
    expect(getPresetsForCategory('infra')).toEqual([]);
    expect(getPresetsForCategory(null)).toEqual(PRESETS);
  });

  it('adds only missing templates and keeps existing selection order', () => {
    expect(togglePresetSelection([], swift)).toEqual(['language/swift', 'global/macos']);
    expect(togglePresetSelection(['global/macos', 'language/go'], swift)).toEqual([
      'global/macos',
      'language/go',
      'language/swift',
    ]);
  });

  it('removes only the preset templates when all are already selected', () => {
    const selected = ['language/go', 'language/swift', 'global/macos'];
    expect(isPresetFullySelected(selected, swift)).toBe(true);
    expect(togglePresetSelection(selected, swift)).toEqual(['language/go']);
  });
});
