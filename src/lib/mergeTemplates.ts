import type { PreviewEntry, TemplateEntry } from './types';

export interface MergeOptions {
  readonly dedupeLines: boolean;
}

export interface MergeResult {
  readonly content: string;
  readonly hasErrors: boolean;
  readonly loadingCount: number;
  readonly errorTemplates: readonly TemplateEntry[];
}

export function normalizeLineEndings(input: string): string {
  return input.replace(/\r\n?/g, '\n');
}

function collapseBlankLines(lines: readonly string[]): string[] {
  const result: string[] = [];
  let prevBlank = false;
  for (const line of lines) {
    const isBlank = line.trim().length === 0;
    if (isBlank && prevBlank) {
      continue;
    }
    result.push(line);
    prevBlank = isBlank;
  }
  while (result.length > 0 && result[0]?.trim() === '') {
    result.shift();
  }
  while (result.length > 0 && result[result.length - 1]?.trim() === '') {
    result.pop();
  }
  return result;
}

export function mergeTemplates(
  templates: readonly TemplateEntry[],
  cache: ReadonlyMap<string, PreviewEntry>,
  options: MergeOptions,
): MergeResult {
  if (templates.length === 0) {
    return {
      content: '',
      hasErrors: false,
      loadingCount: 0,
      errorTemplates: [],
    };
  }

  const sections: string[] = [];
  const seenRules = new Set<string>();
  const errorTemplates: TemplateEntry[] = [];
  let loadingCount = 0;

  for (const tpl of templates) {
    const header = `# === ${tpl.name} (${tpl.path}) ===`;
    const entry = cache.get(tpl.id);

    if (!entry || entry.status === 'loading') {
      loadingCount += 1;
      sections.push(`${header}\n# [Loading...]`);
      continue;
    }

    if (entry.status === 'error') {
      errorTemplates.push(tpl);
      sections.push(`${header}\n# [Error] Failed to load ${tpl.name}: ${entry.message}`);
      continue;
    }

    const rawLines = normalizeLineEndings(entry.content).split('\n');
    const filtered: string[] = [];

    for (const line of rawLines) {
      const trimmed = line.trim();
      const isCommentOrBlank = trimmed.length === 0 || trimmed.startsWith('#');
      if (options.dedupeLines && !isCommentOrBlank) {
        if (seenRules.has(trimmed)) {
          continue;
        }
        seenRules.add(trimmed);
      }
      filtered.push(line);
    }

    const normalized = collapseBlankLines(filtered);
    sections.push(normalized.length > 0 ? `${header}\n${normalized.join('\n')}` : header);
  }

  return {
    content: `${sections.join('\n\n')}\n`,
    hasErrors: errorTemplates.length > 0,
    loadingCount,
    errorTemplates,
  };
}
