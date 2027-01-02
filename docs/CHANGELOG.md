# Changelog

## 2027-01-01 — consent-gated visitor network details (production)
Merged PR #42 as `f07d0606ff4b04eaed649324b9a0792668b5ab6e`. Extended detailed analytics to include Cloudflare network organization/ASN alongside network IP and approximate city/region, added the private report column and a backward-compatible database migration, and updated the public choice/privacy text. Existing anonymous/off choices and DNT/GPC remain respected; earlier detailed consent is renewed for the expanded fields. Cloudflare preview and production privacy/report assets verified. No synthetic event was sent; earlier anonymous history cannot be recovered.

## 2027-01-02 — dual-channel project enquiry (production)
Merged PR #44 as `716547aef900307cef37e21887e09ec98508db68`. Added email and WhatsApp draft links to the local project-brief preview, both addressed to existing Creative Skroll contact points and carrying the same reviewed brief. No automatic send or server-side form storage; the visitor chooses a channel and sends manually. Production `/contact` and `/privacy` returned HTTP 200; the deployed route bundle includes the email address, both options, and the existing WhatsApp destination.

## 2026-12-02 — zero-cost growth foundation (local)
Added crawlable static output, accurate generated sitemap, route metadata, structured data, legacy redirects, real 404, service pages, FAQ, full portfolio listing and selected work pages, quote/contact workflow, articles, pricing scope and two free tools. Added CI/monitoring and disabled exposed client-side legacy admin scripts; prior source remains in history. Optimized portrait and self-hosted fonts. All 26 generated pages pass static checks and TypeScript compilation; no paid dependencies added.

## 2026-12-02 — follow-up free tools expansion
Added standalone colour palette generator and private image compressor, cross-linked from tools directory. Browser-native colour math and Canvas WebP encoding; no external API or uploads. 28 indexable pages; static build/typecheck/audit passed. Interactive runtime testing pending.

## 2026-12-02 — release 03: conversion privacy and accessibility
Added skip navigation, focus styles, reduced-motion preference, keyboard modal focus and gallery state fix. Changed the contact form to a two-step local preview before WhatsApp, added privacy notice. 29 prerendered pages; build/typecheck, six regression tests and static audit pass. Live site remains the original deployment pending authorized GitHub access.

## 2026-12-02 — release 04: autonomous growth sprint
Added eight static destinations (five buyer guides, two free design utilities and an agency partnership page); 37 total indexable documents and six free tool capabilities. Added structured quote preselection, portfolio-to-service links and additional package scopes. Created 203 responsive WebP derivatives and landscape share artwork; enriched schema, image sitemap and security headers. Added marketing strategy, keyword intent map, four-week content calendar, 12 social drafts, QA and deployment runbooks. Build/typecheck, 12 Python audit tests, 3 Node design tests and 37-page audit passed with no errors or warnings. No deployment, paid dependency or additional spend.

## Release 05 — 3 December 2026
- Introduced SkrollKit by Creative Skroll with homepage and navigation discovery, nine tool entries, and five new dedicated image utility routes.
- Added browser-only format conversion, square and 9:16 still-image layouts, resizer/crop modes and bulk resizing; upgraded image compression with a best-effort target size.
- Added automatic temporary result cleanup after download clicks, manual clearing and a privacy notice; no server/database uploads.
- Added crawlable links, unique tool metadata, practical instructions, FAQ content, WebApplication/breadcrumb JSON-LD and generated-output regression coverage.

## Release 06 (2026-12-03, local checkpoint)

- Added two image resizing tools and their searchable static pages.
- Added ten legacy URL redirects and anonymous, opt-out-aware CTA click instrumentation. The analytics dataset binding is not yet configured.
- No paid dependencies or server-side image uploads.

## 2026-12-06 — International growth candidate
- Remote graphic design services hub with founder context, practical market briefing, selected portfolio, project workflow and direct Q&A.
- International enquiry scope and optional quote currency, country, time zone and budget; preserves local review-before-WhatsApp and existing domestic form.
- Internal links, canonical and Service/BreadcrumbList markup; classification-only service conversion tracking. No new dependencies or costs.

## 2026-12-07 IST — Organic campaign attribution (local candidate)
- Recognize fixed organic social source labels for tagged direct landing links, without storing arbitrary UTM values or changing aggregate referrer semantics.
- Distinguish tagged sources in the private recent-visit history; document the limitation and privacy implications; preserve opt-outs and seven-day retention.
- No new dependencies, database migration, or public routes. International release previously deployed via PR #26; this follow-up remains a local candidate until deployment verified.

## 2026-12-07 IST — Full smoke tests and prerender startup guard (local candidate)
- Tested all 30 live SkrollKit tools; 27 actual completed downloads across 19 export tools. Verified source selection clears on first download in thumbnail tool, and no WhatsApp message sent.
- Fixed early interaction loss by disabling native controls in the static prerendered shell until React replaces it, with a short status on pages with form fields. Preserved static content, links, route/mapping, schema and admin page.
- Added guard regression assertions to existing CI tool catalog tests. 50 JS / 20 Python tests passed; 69 canonical pages, zero SEO audit findings. Preview and deployment still required.

## 2026-12-07 IST — Historic crawl recovery (local candidate)
- Verified complete old crawled-not-indexed example list against current live routes; retain genuinely obsolete paths as 404s.
- Added two exact redirects for packaging quote and logo process legacy URLs plus direct, buyer-focused answers on the corresponding existing canonical pages.
- No new canonical pages, fake pricing, or sitemap count changes; 22 redirect rules now match both hosting configurations.

## 2026-12-07 IST — Organic release production
- Merged PR #27 (5/5 checks) into production at 828f202; Cloudflare deploy ef2b934b succeeded.
- 69/69 live canonical pages, 0 errors/warnings; legacy redirects and target answers verified. Browser thumbnail download successful, source listing cleared.
- Five changed URLs accepted by IndexNow (HTTP 200). Search ranking and revenue not yet verified. ₹0 additional cost.

## 2026-12-07 — Free resource hub and growth measurement (candidate)
- Added /resources with original downloadable brand brief, brand launch checklist and social content planner; three resources, five static assets. Linked from home/toolkit, journal, footer, international workflow and relevant services.
- Added resource click categories and anonymous aggregate dashboard/CSV metrics; existing consent settings and owner authentication retained. Search metadata and pageview allowlists updated; direct file URLs carry noindex in hosting configuration.
- Added international acquisition, original 30-day campaign, digital-product catalogue and weekly growth measurement documentation. No external publication, checkout or fabricated results.
- Local production-mode build passes, 70 canonical pages, 22 redirects, 0 audit errors/warnings, 53 JS + 21 Python tests, 5 HTTP file checks. Hosted preview/browser testing and production deployment pending.

## 2026-12-07 IST — Resource hub production confirmed
- Merged PR #28 after 5/5 checks; Cloudflare deploy 5f42ba55-b288-4ee0-8e27-d8ebd1009aed at 99f7317 successful.
- Five actual downloads passed in preview and production; all five live responses matched files and noindex headers. 70 sitemap URLs, 40 sampled live URLs audited without errors/warnings.
- Google indexing request accepted; four IndexNow URLs accepted (HTTP 200). Daily automation checkpoint refreshed. No additional expenditure, external campaign publication or new checkout.

## 2026-12-07 IST — Remaining-task candidate (not deployed)
- Verified production owner login, filters, resource reporting, CSV export and logout; fixed resource count unit label.
- Added a targeted, early motion graphics quote enquiry/brief-template link based on the observed generative search signal. No new prices or commitments.
- Official mobile lab audits confirmed strong resource/tool metrics and identified homepage portrait and contrast opportunities. Added six responsive derivative images, retained originals; clarified WhatsApp link and service-card contrast.
- Prepared actual distribution fields for Behance, Pinterest and Product Hunt; external publication remains gated. 56 JavaScript + 21 Python tests, TypeScript/build and complete static crawl passed. 70 canonical routes remain, 0 errors/warnings. Git CLI remote auth blocked.

### 2026-12-07 — Mobile browser regression gate (candidate)
- Add loopback-only ChromeDriver mobile touch and download smoke test to the existing free CI quality workflow, with synthetic fixtures and no outgoing lead message.
- Verified static/ordinary tests locally; real Chrome run pending on hosted runner because local ChromeDriver is absent. Do not deploy on failed checks.

## 2026-12-08 IST — Visitor IP visibility (candidate)
- Production baseline 17bb3da (PR #29, Cloudflare release 1b9007c9) succeeded and the production dependency audit returned zero vulnerabilities.
- Investigated missing IPs: anonymous-only events deliberately do not retain IP/city/state; historical anonymous records cannot be reconstructed from this database.
- New preference-free pageviews wait up to 15 seconds for a choice, then flush once on choice, timeout, navigation, or page exit. Explicit detailed permission can cover the pending landing page; no choice stays anonymous, and opting out discards the pending event. No re-identification or historical enrichment, identifiers, database schema/auth changes, or additional costs.
- Added IP-recorded, detailed, anonymous and permitted-but-unavailable filters, plus coverage counts for loaded recent pageviews. Clarified public privacy notice and admin labels; retention and aggregate-only CSV remain unchanged.
- Recorded local tests/build/static audit; see release checks before deploying. No production deployment implied by candidate.
