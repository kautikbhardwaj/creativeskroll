# SEO audit — 2 December 2026

## Production baseline (unchanged live site)
A sampled HTTP fetch of the existing homepage and sitemap reports 46 sitemap URLs, 11 errors and 2 warnings. The expanded audit is stricter than previous releases. Only the homepage was sampled; these results do not characterize every live page.

# Creative Skroll website audit

**11 errors · 2 warnings**

## Notes
- Live sampled pages: 1 / 46 sitemap URLs; full static coverage occurs in CI.

## Errors
- /: canonical URL missing or mismatch.
- /: no readable H1 in initial HTML.
- /: expected one main landmark with id main-content.
- /: missing skip-to-content link.
- /: og:title missing or differs from page title.
- /: twitter:title missing or differs from page title.
- /: og:description missing or differs from page description.
- /: twitter:description missing or differs from page description.
- /: og:url missing or differs from canonical.
- /: og:image requires an HTTPS image URL.
- /: twitter:image requires an HTTPS image URL.

## Warnings
- /: title may be long (67 characters).
- /: no JSON-LD structured data.

## Local release
The development branch addresses missing static HTML, metadata, headings, schema, internal links and crawlable page output. The eight newly authored destinations are intended to capture specific buyer needs and offer practical tools, not guarantee rankings. The production baseline must be rechecked after an authorized deployment. Indexing and AI answer inclusion cannot be guaranteed; confirm using verified Search Console, Bing and query-level observation.

### Verified local release 04
# Creative Skroll website audit

**0 errors · 0 warnings**

## Notes
- Build directory: `dist`
- Static output: 502 files, 22.11 MiB (not an estimate of transfer size).
- Checked 37 of 37 sitemap URLs, their internal links, and 316 local HTML asset references.
# Creative Skroll website audit

**0 errors · 0 warnings**

## Notes
- Build directory: `dist`
- Static output: 502 files, 22.11 MiB (not an estimate of transfer size).
- Checked 37 of 37 sitemap URLs, their internal links, and 316 local HTML asset references.

## Release 05: SkrollKit
Five new unique static tool pages carry self-canonical URLs, titles, descriptions, user instructions, FAQs and appropriate structured data. Homepage and site menu link to the free toolkit. Sitemap grows from 37 to 42 pages. Google indexing and ranking are not guaranteed; verify each URL in Search Console after deploying.

## 2026-12-07 candidate: free design resource hub
- /resources is a static unique page addressing brand brief, launch checklist and social planning needs; self-canonical, CollectionPage and BreadcrumbList JSON-LD, visible answers, relevant service links, five direct usable downloads.
- Home/toolkit, footer, articles and international workflow link to the hub. Raw PDF, MD, CSV are not sitemap entries and static header configuration specifies X-Robots-Tag: noindex. Do not block crawler access to these header-bearing URLs.
- Build audit 70/70 canonical pages reachable, 22 precise redirects, 0 errors/warnings. Production remains previous verified 69-page release pending deployment and preview testing; no prediction of indexing timing or traffic.

## 2026-12-07 IST — Verified live resource release
- Production 99f7317; /resources rendered successfully; live sitemap has 70 canonical URLs. Live HTTP audit sampled 40/70, zero errors/warnings. All five resource assets returned 200 with expected bytes and noindex headers.
- Search Console accepted priority crawl request for /resources, initially unknown/not indexed. IndexNow ownership key verified and endpoint returned HTTP 200 for four changed URLs: /resources, /tools, /international-graphic-design, /privacy.
- Monitor data after reporting refresh; request acceptance and technical crawlability do not guarantee indexing, rankings, traffic or revenue.

## 2026-12-07 IST — Actual mobile Lighthouse results at production 99f7317
Official PageSpeed Insights UI, Lighthouse 13.6.0, emulated Moto G Power and slow 4G, single initial loads. API anonymous quota returned 429; official UI returned the following actual lab reports. Field CWV report (5 Dec) states not enough mobile or desktop data. Lab scores are not proof of individual-device usability, organic ranking, or WCAG compliance.

| Route | Performance | Accessibility | Best practices | SEO | LCP | CLS | TBT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| / | 85 | 95 | 100 | 100 | 4.4s | 0.004 | 0ms |
| /resources | 97 | 100 | 100 | 100 | 1.5s | 0 | 0ms |
| /image-compressor | 95 | 100 | 100 | 100 | 3.0s | 0.01 | 0ms |

Homepage report flagged founder portrait and thumbnail sizes, service-card low-contrast gold numbers and ambiguous link labels. Candidate introduces a 400w portrait (20,430 bytes vs original 97,442, 79% smaller for matching source selection), 768w portrait, three small TEDx thumbnails and intermediate 480w sticker, preserving full-resolution artwork. Responsive srcset on home/about; clearer service WhatsApp link and opaque gold card numbers. No claim of post-deploy scores before preview/live testing.
