import { describe, expect, it, vi } from 'vitest';
import { TemplateContentCache } from './templateCache';
import type { TemplateEntry } from './types';

const tplNode: TemplateEntry = {
  id: 'language/node',
  name: 'Node',
  category: 'language',
  path: 'Node.gitignore',
  contentUrl: '/data/templates/language/node.txt',
  sizeBytes: 20,
  blobSha: '111',
};

describe('TemplateContentCache', () => {
  it('caches successful fetches and deduplicates concurrent in-flight requests', async () => {
    const fetchMock = vi.fn(async () => new Response('node_modules/\n', { status: 200 }));
    const cache = new TemplateContentCache({ fetchImpl: fetchMock });

    const [a, b] = await Promise.all([cache.ensure(tplNode), cache.ensure(tplNode)]);
    expect(a).toEqual({ status: 'ready', content: 'node_modules/\n' });
    expect(b).toEqual({ status: 'ready', content: 'node_modules/\n' });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const c = await cache.ensure(tplNode);
    expect(c).toEqual({ status: 'ready', content: 'node_modules/\n' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('records HTTP errors and allows retry via forceReload', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Not Found', { status: 404 }))
      .mockResolvedValueOnce(new Response('dist/\n', { status: 200 }));

    const cache = new TemplateContentCache({ fetchImpl: fetchMock });
    const first = await cache.ensure(tplNode);
    expect(first).toEqual({ status: 'error', message: 'HTTP 404' });

    const retry = await cache.ensure(tplNode, true);
    expect(retry).toEqual({ status: 'ready', content: 'dist/\n' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
