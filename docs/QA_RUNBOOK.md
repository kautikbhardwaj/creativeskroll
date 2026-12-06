# Quality and monitoring runbook

**Budget:** No additional fixed cost through 1 April 2027. Use GitHub Actions standard runners within the applicable free allowance, local test tools and the existing repository. No paid testing service, external API key, paid SEO service, automatic public issue spam, or self-updating production content.

## 1. Release checks (local or CI)

From the repository root, using Node 22 LTS (current patch; Node 24 also works) and Python 3.11+:

```sh
npm ci --no-audit --no-fund
npm run build
npm run typecheck
python3 -m unittest discover -s scripts -p 'test_audit_site.py'
node --experimental-strip-types --test scripts/test-design-math.mjs
python3 scripts/audit-site.py --dist dist
```

`quality.yml` runs these checks on pushes and pull requests using a short, read-only job; its dependency audit is advisory rather than an automatic upgrade. Do not release if the build, typecheck, regressions or static audit fails. Record any remaining warnings with reasons. Do not run two builds simultaneously because both write `dist`, `dist-ssr` and the generated route tree.

## 2. What the static audit checks

- Every canonical sitemap route has its own initial HTML; a generic SPA fallback is not acceptable. Sitemap entries are unique, HTTPS, same-host and exclude retired admin paths. Robots policy permits the target crawlers on public pages.
- Page-specific title, description and canonical; readable H1; no `noindex`; consistent Open Graph/Twitter title, description, image and URL; JSON-LD must parse when present. Missing JSON-LD and unusually long titles/descriptions are warnings, not assertions about ranking.
- Document language, `main-content` landmark/skip link, unique DOM IDs, resolvable `aria-labelledby`, `aria-describedby` and `label[for]`, labels for ordinary form controls, alt attributes for all images (empty alt is valid for intentionally decorative images).
- All internal links target existing content; static fragments are checked and warned if missing. Local script, stylesheet, font, image, social image, video poster, media and `srcset` references resolve; CSS `url()` references resolve. External media and social links are not fetched or guaranteed available.
- 25 MiB per static file and 20,000 total files are hard build limits reflecting the intended Cloudflare Pages Free configuration. Project size over 100 MiB, JS bundle over 600 KiB or CSS over 200 KiB produces advisory warnings. These are uncompressed file sizes, not performance scores. Check provider limits before each migration or major expansion.
- Dedicated `404.html` has `noindex` and no canonical; retired admin/update-bot placeholders are `noindex` if retained. Redirect destination files must exist, and a broad 200 SPA rewrite is rejected.

The audit is not a comprehensive accessibility or structured-data semantic validator, security penetration test, performance measurement, visual regression suite, nor an indexing guarantee. It does not execute client JavaScript. It checks the explicitly encoded invariants and catches regression failures.

## 3. Interactive verification on preview before cutover

Run `npm run preview -- --host 127.0.0.1` locally or open the provider's preview domain. Test desktop and mobile widths (e.g. 360, 768 and 1440 px), plus keyboard without a mouse:

- Open home, about, services, a service detail, portfolio, a project detail, blog, article, contact, pricing, privacy, FAQs, and every free tool. Reload nested URLs directly. Verify the gallery, mobile nav, sticky headers, images, and external-link destinations.
- Tab from page start; skip link focuses main content; focus is visible. Open and close gallery modal by keyboard, including Escape; check focus return and category switching. Try reduced-motion browser setting. Look for any invisible focus or horizontal scrolling.
- Fill contact form with fictitious test content; preview locally and verify the message reflects fields. Do not send a WhatsApp test message; verify that WhatsApp is reached only by a deliberate click. No lead may be represented as stored or sent after a mere preview.
- Use contrast and sizing calculators with known examples; test palette controls, brief generator, copy/download actions actually produce expected content; test image compression using a non-sensitive sample. Verify browser DevTools Network does not show selected file uploads. Test file-type errors, oversized files, and reset state.
- Check direct route, 301 legacy-route redirects, and unknown path (real 404). Preview and production pages should render equivalent content; canonical URL must use the public `www` URL, not the preview URL. Preview should be non-indexable or owner-protected.
- Manually inspect Lighthouse / PageSpeed Insights when browser access is available. Review mobile LCP, CLS, INP and accessibility. Do not infer field Core Web Vitals from one lab run.

**Runtime browser checks pending at current local development checkpoint:** a working browser executable was not available in the build environment. Static verification is valuable but does not replace these checks.

## 4. Production monitoring

`monitor.yml` is read-only, requires no secrets, and uses short run times:

| Schedule (IST) | Check |
|---|---|
| Daily, 07:47 | Homepage, sitemap and crawler policy |
| Sunday, 09:08 | Rotating sample of up to 40 public sitemap routes; canonical/SEO/accessibility invariants, noindex headers, real HTTP 404 |
| On demand | Same bounded full sample via workflow dispatch |

GitHub runs the scheduled workflows from the repository's default branch, not an unmerged feature branch. Scheduled runs can be delayed or skipped; a public repository's inactive schedules may be disabled after 60 days without activity. Check the Actions tab weekly. No automated paid service or notification account has been enabled. Use GitHub's existing failure notifications if owner-enabled.

Run manually:

```sh
python3 scripts/audit-site.py --live
python3 scripts/audit-site.py --live-full --limit 40
```

Each site probe has an 8-second timeout and limited response size; weekly pages are fetched using four workers and not repeated endlessly on failure. A transient network error is a failed check, not proof the site is offline. Inspect provider deployments and independently confirm in a browser before rollback.

## 5. Zero-cost runner control and failure triage

- Public repositories using standard GitHub-hosted runners currently have free standard Actions usage; private repositories have plan-specific allowances. Keep repository privacy unchanged. Verify current allowance and set a zero additional spending policy/budget before enabling any workflow that could incur charges. Do not enable a paid runner, increase overage limit, or retain build artifacts unnecessarily.
- CI max 8 min, monitor max 4 min, cancellation of superseded CI runs; typical runs should be considerably shorter. A 31-day month with four/five weekly samples has at most 36 scheduled monitor jobs; the 4-min cap implies roughly 144 runner minutes before considering retries/CI. Check billing/usage and batch changes if approaching free limits. Schedules do not guarantee continuous uptime or a fixed zero per-run runtime.
- Open **GitHub > Actions > workflow > failing job > summary**. A missing route/asset/canonical is a release blocker; repair source, run local CI, commit, verify preview; do not change live files by hand. For a monitor failure, check the latest deployment, DNS/TLS and HTTP status. Roll back a verified regression using the deployment runbook.
- For advisory dependency findings, investigate actual impact and upgrade deliberately with tests. Do not run `npm audit fix --force` unattended.

## 6. Monthly organic-growth review (owner-authorized access)

Use Search Console and, if authorized, Bing Webmaster Tools/Google Analytics data. Track indexed canonical pages, sitemap errors, impressions, clicks, qualified inbound enquiries, search referrals including AI referrals when identifiable, and real project/retainer revenue. Record date ranges and actual measurement source; report unavailable data as unavailable. No invented figures or guarantees. Do not create tracking integrations or store personal lead data without verified consent/privacy rules.

Official reference links: [Actions billing](https://docs.github.com/en/actions/concepts/billing-and-usage), [schedule semantics](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [Cloudflare Pages limits](https://developers.cloudflare.com/pages/platform/limits/), [Google Search Console](https://search.google.com/search-console/).

## SkrollKit interactive preview checks
- Upload a non-square PNG; convert to JPG, PNG, WebP and BMP, and try AVIF only when the browser supports encoding.
- Verify 1080×1080 and 1080×1920 downloads, contain/cover/stretch, transparency, custom backgrounds and constrained dimensions.
- Try compression target KB, unsupported or oversized files, a ten-image batch, keyboard-only controls, clear/reset and navigation away.
- Download and verify the temporary result disappears after ten minutes while the page is active. Check the downloaded file remains on disk; verify no image bytes are uploaded or stored server-side.
- Test on a mobile and desktop browser before production promotion.

### Full browser smoke run — 7 December 2026 IST
Use two synthetic PNGs (640×480, known top-left colour #304C71), first-party analytics Off, no customer files. A completed browser download event is required, not just a visible link. Exercise all 19 downloadable tools; expect 27 files for one run: 19 single outputs plus five extra favicon sizes and one extra output each from bulk resize, format and compression. Validate the remaining 11 calculators/generators with known inputs, e.g. 4×6 in at 300 PPI = 1200×1800, red RGB 255/0/0, 1600-wide 16:9 = 1600×900. Confirm a synthetic enquiry preview without opening WhatsApp. Do not count smoke traffic as customers or leads.

**Prerender startup regression:** reload a tool on a slow connection and attempt input before the route's React tree mounts. Generated native controls should be visibly disabled and a short status shown; real navigation links must still work. Once JS is ready, the status disappears and native file selection remains available. Select synthetic fixture, produce output, download, confirm the selection clears; keep result visible on a foreground tab to observe the ten-minute cleanup. The candidate's static guard is regression-tested with markup fixtures and all built tool/contact files. Browser preview gate remains mandatory before production deployment.

## Free resource hub release gate (7 Dec 2026)
1. Run production-mode build, typecheck, all JS tests and Python audit. CI includes test-resources.mjs.
2. On actual Cloudflare preview visit /resources at desktop and mobile sizes. Check one H1, the three cards, accessible link names, text readability, and links from home/tools/journal/international.
3. Click all five download controls in a real browser; verify file names, actual nonempty content and type (two printable 2-page PDFs, two editable text files, one 12-row CSV). Confirm direct file GETs carry X-Robots-Tag: noindex.
4. For test clicks, disable first-party analytics in footer preferences on a real site. Use a local intercepted/synthetic analytics test only for the resource IDs and aggregate dashboard, not production events counted as real customers.
5. Review admin login and existing reports, new resource-click breakdown and CSV column, without exporting individual identifiers. Verify absence of extra data collection/DB migrations.
6. After approved merge, verify production commit, sitemap has 70 current URLs, all five download assets and live page, and use appropriate new canonical URL submissions rather than repetitive full-sitemap requests.
