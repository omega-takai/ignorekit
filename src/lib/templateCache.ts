import type { PreviewEntry, TemplateEntry } from './types';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface TemplateLoaderOptions {
  readonly fetchImpl?: FetchLike;
  readonly timeoutMs?: number;
}

export class TemplateContentCache {
  private readonly entries = new Map<string, PreviewEntry>();
  private readonly inflight = new Map<string, Promise<PreviewEntry>>();
  private readonly fetchImpl: FetchLike;
  private readonly timeoutMs: number;

  constructor(options: TemplateLoaderOptions = {}) {
    this.fetchImpl = options.fetchImpl ?? ((url, init) => fetch(url, init));
    this.timeoutMs = options.timeoutMs ?? 5000;
  }

  get(id: string): PreviewEntry | undefined {
    return this.entries.get(id);
  }

  snapshot(): ReadonlyMap<string, PreviewEntry> {
    return new Map(this.entries);
  }

  async ensure(template: TemplateEntry, forceReload = false): Promise<PreviewEntry> {
    const existing = this.entries.get(template.id);
    if (!forceReload && existing && existing.status === 'ready') {
      return existing;
    }

    const pending = this.inflight.get(template.id);
    if (pending) {
      return pending;
    }

    this.entries.set(template.id, { status: 'loading' });

    const promise = (async (): Promise<PreviewEntry> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await this.fetchImpl(template.contentUrl, {
          signal: controller.signal,
          headers: { Accept: 'text/plain' },
        });
        if (!res.ok) {
          const errEntry: PreviewEntry = {
            status: 'error',
            message: `HTTP ${res.status}`,
          };
          this.entries.set(template.id, errEntry);
          return errEntry;
        }
        const content = await res.text();
        const readyEntry: PreviewEntry = { status: 'ready', content };
        this.entries.set(template.id, readyEntry);
        return readyEntry;
      } catch (err) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        const message = isAbort
          ? `Timeout (${this.timeoutMs}ms)`
          : err instanceof Error
            ? err.message
            : 'Unknown fetch error';
        const errEntry: PreviewEntry = { status: 'error', message };
        this.entries.set(template.id, errEntry);
        return errEntry;
      } finally {
        clearTimeout(timer);
        this.inflight.delete(template.id);
      }
    })();

    this.inflight.set(template.id, promise);
    return promise;
  }

  async ensureAll(templates: readonly TemplateEntry[]): Promise<ReadonlyMap<string, PreviewEntry>> {
    await Promise.allSettled(templates.map((tpl) => this.ensure(tpl)));
    return this.snapshot();
  }
}
