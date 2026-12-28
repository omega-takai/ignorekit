# IgnoreKit

Static `.gitignore` builder with `github/gitignore` template search, visual multi-selection, on-demand merged preview, download, and URL sharing.

## Features

- **Official `github/gitignore` catalog**: Static `templates.json` (`language` / `global` / `community`) + on-demand `/data/templates/<id>.txt` preview with in-memory cache and in-flight deduplication.
- **Merged preview & download**: LF normalization, blank-line collapsing, optional duplicate rule removal (off by default to preserve `!pattern` order), copy with fallback, and `.gitignore` download.
- **URL query sync**: Shareable `?t=...&dedupe=1` with `replaceState` & `popstate`.
- **Pages & SEO**: `/` (`WebApplication` JSON-LD), `/about/` (`AboutPage` + `BreadcrumbList` JSON-LD), `/404` (`noindex`), OGP (`public/ogp.png`, 1200×630), Twitter Card, and Cloudflare Workers Static Assets `_headers`.

## Quick Start

```bash
mise install
pnpm install
pnpm run sync:templates   # Optional: fetch full github/gitignore catalog
pnpm run dev
```

## Verification

```bash
pnpm exec astro check
pnpm run lint
pnpm test
pnpm run build
npx wrangler deploy --dry-run
```
