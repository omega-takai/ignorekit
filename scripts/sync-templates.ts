#!/usr/bin/env node
/**
 * Syncs .gitignore templates from github/gitignore via Git Trees API (recursive=1).
 * Classifies into language (root), global (Global/), and community (community/),
 * resolves symlinks (mode 120000), and writes:
 *   - public/data/templates.json
 *   - public/data/templates/<id>.txt
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import type { TemplateCategory, TemplateEntry, TemplatesIndex } from '../src/lib/types.ts';

const REPO = 'github/gitignore';
const BRANCH = 'main';
const TREE_API = `https://api.github.com/repos/${REPO}/git/trees/${BRANCH}?recursive=1`;
const RAW_BASE = `https://raw.githubusercontent.com/${REPO}`;
const MAX_CONCURRENCY = 8;
const MAX_RETRIES = 3;
const MAX_SYMLINK_DEPTH = 3;
const MAX_FILE_BYTES = 512 * 1024;

interface GitTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree' | 'commit';
  sha: string;
  size?: number;
}

interface GitTreeResponse {
  sha: string;
  truncated: boolean;
  tree: GitTreeItem[];
}

export function isSafeRelativePath(relPath: string): boolean {
  if (!relPath || relPath.startsWith('/') || relPath.includes('\0')) return false;
  const parts = relPath.split('/');
  return parts.every((part) => part !== '' && part !== '.' && part !== '..');
}

export function classifyPath(relPath: string): TemplateCategory {
  if (relPath.startsWith('Global/')) return 'global';
  if (relPath.startsWith('community/')) return 'community';
  return 'language';
}

export function buildTemplateId(relPath: string, category: TemplateCategory): string {
  const withoutExt = relPath.replace(/\.gitignore$/i, '');
  if (category === 'language') {
    return `language/${withoutExt.toLowerCase()}`;
  }
  return withoutExt.toLowerCase();
}

export function buildDisplayName(relPath: string, category: TemplateCategory): string {
  const base = path.posix.basename(relPath, '.gitignore');
  if (category === 'community') {
    const dir = path.posix.dirname(relPath).replace(/^community\/?/, '');
    if (dir && dir !== '.') {
      return `${base} (${dir})`;
    }
  }
  return base;
}

async function fetchWithRetry(url: string, headers: Record<string, string>): Promise<Response> {
  let attempt = 0;
  while (true) {
    attempt += 1;
    const res = await fetch(url, { headers });
    if (res.ok) return res;

    const retryable = res.status === 403 || res.status === 429 || res.status >= 500;
    if (!retryable || attempt > MAX_RETRIES) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }

    const retryAfter = res.headers.get('retry-after');
    const reset = res.headers.get('x-ratelimit-reset');
    let delayMs = 1000 * 2 ** (attempt - 1) + Math.floor(Math.random() * 300);
    if (retryAfter && /^\d+$/.test(retryAfter)) {
      delayMs = Math.min(Number(retryAfter) * 1000, 30_000);
    } else if (res.headers.get('x-ratelimit-remaining') === '0' && reset && /^\d+$/.test(reset)) {
      const waitSec = Math.max(1, Number(reset) - Math.floor(Date.now() / 1000));
      delayMs = Math.min(waitSec * 1000, 30_000);
    }
    await new Promise((r) => setTimeout(r, delayMs));
  }
}

async function runPool<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const current = idx++;
      const item = items[current];
      if (item !== undefined) {
        results[current] = await fn(item);
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

async function main() {
  const outRoot = path.resolve(process.cwd(), 'public/data');
  const indexPath = path.join(outRoot, 'templates.json');
  const templatesDir = path.join(outRoot, 'templates');
  const offline = process.argv.includes('--offline');

  if (offline) {
    console.log('[sync] --offline specified; keeping existing public/data/templates.json');
    return;
  }

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'ignorekit-template-sync',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  let existingIndex: TemplatesIndex | null = null;
  try {
    existingIndex = JSON.parse(await fs.readFile(indexPath, 'utf-8')) as TemplatesIndex;
  } catch {
    existingIndex = null;
  }

  const treeRes = await fetchWithRetry(TREE_API, headers);
  const treeData = (await treeRes.json()) as GitTreeResponse;

  if (treeData.truncated) {
    throw new Error('GitHub Git Trees response was truncated; aborting sync.');
  }

  if (existingIndex && existingIndex.treeSha === treeData.sha) {
    console.log(`[sync] Up to date (treeSha=${treeData.sha.slice(0, 7)})`);
    return;
  }

  const blobs = treeData.tree.filter(
    (item) =>
      item.type === 'blob' &&
      item.path.endsWith('.gitignore') &&
      isSafeRelativePath(item.path) &&
      (item.size ?? 0) <= MAX_FILE_BYTES,
  );

  const blobByPath = new Map(blobs.map((b) => [b.path, b]));
  const existingByPath = new Map((existingIndex?.templates ?? []).map((t) => [t.path, t]));

  const rawContents = new Map<string, string>();
  await runPool(blobs, MAX_CONCURRENCY, async (item) => {
    const prev = existingByPath.get(item.path);
    const category = classifyPath(item.path);
    const id = buildTemplateId(item.path, category);
    const localFile = path.join(templatesDir, `${id}.txt`);
    if (prev && prev.blobSha === item.sha && item.mode !== '120000') {
      try {
        rawContents.set(item.path, await fs.readFile(localFile, 'utf-8'));
        return;
      } catch {
        // Re-fetch if local file missing
      }
    }
    const rawUrl = `${RAW_BASE}/${treeData.sha}/${encodeURI(item.path)}`;
    const res = await fetchWithRetry(rawUrl, { 'User-Agent': 'ignorekit-template-sync' });
    rawContents.set(item.path, await res.text());
  });

  function resolveSymlink(item: GitTreeItem, depth = 0): { content: string; aliasOf?: string } {
    const text = rawContents.get(item.path) ?? '';
    if (item.mode !== '120000') {
      return { content: text };
    }
    if (depth >= MAX_SYMLINK_DEPTH) {
      throw new Error(`Symlink depth exceeded for ${item.path}`);
    }
    const targetRel = path.posix.normalize(
      path.posix.join(path.posix.dirname(item.path), text.trim()),
    );
    if (!isSafeRelativePath(targetRel)) {
      throw new Error(`Unsafe symlink target "${targetRel}" in ${item.path}`);
    }
    const targetItem = blobByPath.get(targetRel);
    if (!targetItem) {
      throw new Error(`Broken symlink target "${targetRel}" in ${item.path}`);
    }
    const resolved = resolveSymlink(targetItem, depth + 1);
    return { content: resolved.content, aliasOf: targetRel };
  }

  const entries: TemplateEntry[] = [];
  for (const item of blobs) {
    const category = classifyPath(item.path);
    const id = buildTemplateId(item.path, category);
    const name = buildDisplayName(item.path, category);
    const { content, aliasOf } = resolveSymlink(item);
    const targetFile = path.join(templatesDir, `${id}.txt`);
    await fs.mkdir(path.dirname(targetFile), { recursive: true });
    await fs.writeFile(targetFile, content, 'utf-8');

    entries.push({
      id,
      name,
      category,
      path: item.path,
      contentUrl: `/data/templates/${id}.txt`,
      ...(aliasOf ? { aliasOf } : {}),
      sizeBytes: Buffer.byteLength(content, 'utf-8'),
      blobSha: item.sha,
    });
  }

  entries.sort((a, b) => a.name.localeCompare(b.name, 'en'));

  const index: TemplatesIndex = {
    version: '1.0.0',
    generatedAt: new Date().toISOString(),
    sourceRepo: REPO,
    treeSha: treeData.sha,
    count: entries.length,
    templates: entries,
  };

  await fs.mkdir(outRoot, { recursive: true });
  await fs.writeFile(indexPath, `${JSON.stringify(index, null, 2)}\n`, 'utf-8');
  console.log(`[sync] Wrote ${entries.length} templates (treeSha=${treeData.sha.slice(0, 7)})`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error('[sync] Failed:', err);
    process.exit(1);
  });
}
