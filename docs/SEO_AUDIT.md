# SEO audit — 2 December 2026

## 2026-12-28 IST — refreshed search reports and exclusion review

- Google Search Console's sitemap report is successful for `https://www.creativeskroll.com/sitemap.xml`: last read 25 December, 70 pages discovered. This closes the earlier 69-versus-70 count discrepancy.
- Google Search Console performance and indexing panels were refreshed. Account-only metrics are not copied into this public repository. The current sitemap report confirms all 70 submitted pages were discovered, closing the earlier sitemap discrepancy.
- Checked all 9 listed soft-404 examples on production. Six already redirect to closely related current destinations (`/blog/social-media-design-packages-india`, `/services/brand-identity-design-india`, `/hire`, `/blog/brand-identity-design-cost-india-2026`, `/blog/brand-identity-for-startups-india`, `/blog/logo-design-cost-jaipur-2026`); three obsolete city/how-to paths return 404. No unrelated redirects were added. Four other reported historical 404 paths were also checked; each returns 404 and has no current source reference, so no misleading replacement link or redirect was added.
- Bing Webmaster performance, URL, AI-citation, and backlink panels were refreshed; account-only values are not copied into this public repository. The canonical sitemap submitted on 28 December has now processed successfully: 70 URLs discovered, zero errors and zero warnings.
- Cloudflare account review confirmed the current Workers Free plan at $0 and the existing production Pages Functions configuration, including its production conversion binding. Preview has no analytics or database bindings. No settings or plan were changed, and no synthetic event was sent. Workers pricing applies to Pages Functions; monitor usage against the published free limits. The private application owner report remains separately authenticated and was not accessed.
- Live contact and image-compressor pages rendered and their controls became available after hydration. No enquiry was submitted and no client file was selected. The current local branch's build and static review passed; this does not replace owner-only dashboard checks.
- The 390×844 mobile review found homepage horizontal overflow from the portfolio coverflow rail and off-canvas artwork. Both are now contained. PR #37's Cloudflare preview (commit `27bea99`) had no horizontal overflow on the homepage, tools, or international prefilled enquiry; the gallery Next control advanced correctly. Hosted build, tests, static audit and ChromeDriver mobile smoke all passed. PR #37 merged as `3e40e5a`, and Cloudflare production deployment succeeded. The production homepage was rechecked at 390×844 with no horizontal overflow; the post-deploy live audit sampled 40/70 routes with zero errors and warnings. No enquiry was submitted.
- The qualitative competitor/keyword map and the existing service/local/international, attribution/E-E-A-T, image and video, and crawler reviews remain as documented in the 11 December sections. No fabricated volume, client outcomes, prices, video details, office locations, or backlink claims were introduced. `robots.txt` permits `OAI-SearchBot` and public crawling while excluding private admin paths.
- Remaining account-dependent checks: private owner conversion report; owner review of legacy Firebase security/credentials; authorized social publishing and legitimate editorial link opportunities. No paid service, account permission, DNS, production setting, or telemetry was changed.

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

## 2026-12-11 IST — refreshed public crawl and mobile lab

- Live audit: `python scripts/audit-site.py --live-full --limit 40` checked 40 of 70 sitemap URLs, with 0 errors and 0 warnings. This is a bounded sample, not a 70-page live crawl.
- Local candidate build: 70 of 70 canonical sitemap pages, 22 exact redirects, 322 local HTML asset references, 0 static audit errors/warnings; 584 generated files, 23.46 MiB total output.
- PageSpeed Insights used Lighthouse 13.7.0, emulated Moto G Power, slow 4G, single initial load. CrUX showed “No Data”; these are lab results, not field Core Web Vitals or a guarantee of individual-device accessibility.

| Route | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS | Speed Index | Report |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `/` | 90 | 100 | 100 | 100 | 0.9 s | 3.6 s | 0 ms | 0.004 | 1.5 s | [PageSpeed](https://pagespeed.web.dev/analysis/https-www-creativeskroll-com/ciomzpuvw4v80b1en4sfhj?form_factor=mobile) |
| `/resources` | 92 | 100 | 100 | 100 | 0.9 s | 3.3 s | 10 ms | 0.029 | 1.1 s | [PageSpeed](https://pagespeed.web.dev/analysis/https-www-creativeskroll-com-resources/cz23knt0ije9vzj21ivkxe?form_factor=mobile) |
| `/image-compressor` | 93 | 100 | 100 | 100 | 0.9 s | 3.2 s | 0 ms | 0.001 | 1.2 s | [PageSpeed](https://pagespeed.web.dev/analysis/https-www-creativeskroll-com-image-compressor/tt6ek2629s36dx8xgkjxs5?form_factor=mobile) |

The homepage report estimates 141 KiB of potential image-delivery savings and 110 ms from render-blocking requests. Performance remains at 90; inspect the specific asset recommendations before changing image quality or layout. Accessibility scores are automated checks and do not replace keyboard, screen-reader or touch testing.

The public `robots.txt` permits `*` and explicitly permits `OAI-SearchBot`, while excluding `/admin` and `/update-bot`; it points to the canonical HTTPS sitemap. At the initial check, the signed-in Google account lacked property access and Bing listed only `echelbee.in`; the later Search Console access and report status are recorded below. No ownership, DNS, index-submission or validation settings were changed. The 7 December private-report snapshot remains historical; refreshed clicks, exclusion reasons and backlinks are still unknown.

The initial candidate improved article attribution by linking the Creative Skroll publisher to the founder page, qualified rights and file-handover language, and removed unverified response-time and project-start promises from the About and contact sections and service FAQs. No new client, award, ranking, price or outcome claims were added. PR #31 was later merged on 11 December after successful checks and preview review; production evidence is recorded below.

### Local, international, image/video and crawler review

- The existing Jaipur service landing page is the local-intent destination; Organization structured data identifies Jaipur, Rajasthan, India. The international page explicitly describes remote collaboration from Jaipur and disclaims foreign physical offices. It is a single English page with no translated or region-specific variants, so no `hreflang` set was added.
- Existing portfolio and service images use descriptive alternative text where they convey project content; decorative thumbnails use empty alt text. The image sitemap is generated. Responsive source sets and WebP previews already exist for supported artwork. No additional image changes were justified from the sampled mobile lab results alone.
- Video showcase embeds use Google Drive. Publicly verifiable upload dates, durations, transcripts and stable video file URLs were not available in the audited source, so no `VideoObject` data or transcript claims were added.
- The live `robots.txt` permits public crawling for `*` and explicitly for `OAI-SearchBot`, disallows `/admin` and `/update-bot`, and names the HTTPS sitemap. The live admin API returns HTTP 401 without a session; `/admin` returns `X-Robots-Tag: noindex, nofollow`.
- At the time of the initial audit, no current indexing-exclusion or backlink report could be asserted without Creative Skroll property access. The later access and report status are recorded below. Historical 7 December figures remain historical, not a refreshed baseline.
- The Cloudflare Pages preview for commit `3317df1` rendered the homepage, About page, `/blog/logo-design-quote`, `/international-graphic-design` and `/hire-graphic-designer-jaipur`. The homepage timing copy, rights guidance and linked founder attribution were visible. The Vercel-generated PR alias returned `404 DEPLOYMENT_NOT_FOUND`; the successful Cloudflare preview was used for review.

### 2026-12-11 IST — Search Console access granted; report refresh pending

- Search Console now loads the `creativeskroll.com` domain property for the signed-in account. Settings says the property was added to the account on 11 December 2026; Users and permissions lists the account as a verified owner.
- Performance, Pages indexing, Experience, Enhancements and Links reports still display “Processing data, please check again in a day or so.” Current clicks, query rankings, indexing-exclusion reasons and backlinks therefore remain unavailable. The historical 6 December performance and 30 November coverage figures are not current replacements.
- The submitted `https://www.creativeskroll.com/sitemap.xml` is successful; Search Console last read it on 6 December 2026 and reports 69 discovered pages, 0 videos. The live sitemap currently contains 70 canonical pages, so discovery is one page below the sitemap count; identify the specific URL after the report refresh rather than resubmitting unchanged URLs.
- URL Inspection reported “URL is on Google” and “Page is indexed” for `/`, `/resources`, `/hire-graphic-designer-jaipur` and `/international-graphic-design`. No indexing requests were submitted.
- Manual Actions and Security Issues both report “No issues detected.”
- Bing Webmaster's selector now shows the Creative Skroll entry as verified after the site-specific HTML meta tag was published; the pre-existing Bing verification tag was preserved. No Search Console-to-Bing account connection or DNS change was made.

### 2026-12-11 IST — Bing reports and homepage inspection

- Bing Webmaster confirmed Creative Skroll site addition after the site-specific tag went live. Production homepage returns HTTP 200 and contains both the existing and new verification tags; the PR #31 merge commit is `2fbd7f78beb859e824f1255dc93f17f3f48b3fd8`.
- Bing lists 1 known sitemap, successful, 0 errors, 0 warnings, last submitted and crawled 5 December 2026, with 67 discovered URLs. The live sitemap contains 70 canonical URLs. Do not resubmit the unchanged sitemap.
- Search Performance says to check back in 48 hours while data is prepared. Backlinks and Site Explorer display “No data available”; this is not evidence of zero backlinks or zero indexed URLs. Bing’s homepage says reports may take up to 48 hours after verification.
- Bing URL Inspection: homepage and `/hire-graphic-designer-jaipur` are “Indexed successfully”; `/resources` (discovered 7 December) and `/international-graphic-design` (discovered 6 December) are “Discovered but not crawled.” Earlier IndexNow notifications for these routes were accepted; no duplicate URL submissions were sent. The homepage live test says it can be indexed. Its cached Bing index says H1 missing, while current production HTML has one H1; treat the cached diagnostic as stale.
- The homepage live SEO/GEO test reported 9 missing image-alt instances. Production HTML inspection found 9 empty-alt values among the stage’s hidden stacked previews and labeled portfolio thumbnail buttons. PR #32 now uses each portfolio item’s existing factual alt description for those images and was merged as `9ca5c1ee71ed1635c5d31760b07939f767fac134`. The updated production homepage returns HTTP 200 and has 18 image elements with no missing or empty alt values, plus one H1. Bing’s fresh live homepage test now says “URL can be indexed by Bing” and “No SEO/GEO issues found,” with 2 markup types. The cached Bing index diagnostic still says H1 missing despite the verified live H1; treat that stored diagnostic as stale until Bing refreshes it.

### 2026-12-11 IST — mobile performance review

- Refreshed PageSpeed Insights for the homepage after PR #32. The 20:24 IST mobile lab run reports Performance 90, FCP 0.9 s, LCP 3.7 s, TBT 0 ms and CLS 0.004 on an emulated Moto G Power with slow 4G. CrUX has no field data.
- Image delivery estimates 141 KiB of possible savings. The audited TEDx coverflow thumbnails were supplied with `sizes="100px"` despite 68 px inactive and 96 px active CSS widths, and Lighthouse selected their 320 px sources for thumbnails displayed around 82 px.
- A narrow responsive-image change adds 200 px WebP candidates for the TEDx thumbnails and declares the rail’s actual 68/96 px widths. It preserves the existing quality setting, original artwork, layout and consent behavior. The three new files total 24,782 bytes versus 56,212 bytes for the three 320 px candidates; this is a candidate-size comparison, not a measured Lighthouse saving.
- The same production report attributes the homepage LCP candidate to the analytics-preference notice with 1,090 ms element-render delay; the render-blocking stylesheet estimate is 130 ms. Neither was changed because they involve consent rendering or a small critical stylesheet path.
- Cloudflare preview PageSpeed at 20:34 IST reports Performance 86 and LCP 4.3 s (FCP 0.9 s, TBT 0 ms, CLS 0.004). Estimated image-delivery savings are 89 KiB versus 141 KiB in the production baseline, and the TEDx rail thumbnails no longer appear in its oversized-image table. This estimate is not a direct transfer measurement; the score and LCP are noisy across the different preview and production hosts. The preview reports SEO 69 because preview indexing is blocked, as intended. A repeat production run at 20:37 IST reports Performance 90 and LCP 3.6 s (FCP 0.9 s, TBT 0 ms, CLS 0.004), consistent with the earlier baseline and supporting host/run variance.
- PR #34 merged to `growth/zero-cost-foundation` as `620e8c7a3061650d54ad3fecc707eb057862f57e`. After deployment, the production homepage returned HTTP 200 with all three 200 px TEDx WebP candidates in its responsive source sets and the corrected 68/96 px `sizes`; each new image asset also returned HTTP 200. The production branch quality workflow succeeded.
- Post-deploy PageSpeed Insights at 20:41 IST reports Performance 90, FCP 0.9 s, LCP 3.6 s, TBT 0 ms and CLS 0.004; CrUX still has no field data. Lighthouse's estimated image-delivery opportunity is 89 KiB versus 141 KiB before the change. This is a 52 KiB reduction in the estimated opportunity, not a measurement of transferred bytes or proof of improved field performance. The score remained 90; the small lab LCP difference is not presented as a demonstrated gain.
