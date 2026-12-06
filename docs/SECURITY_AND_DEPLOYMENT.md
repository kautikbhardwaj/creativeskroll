# Security and deployment checkpoint

The original public admin page used client-side hardcoded credentials and sessionStorage as access control. Anyone with access to its source could discover those credentials. Legacy admin and update-bot public files are replaced by an unavailable notice; prior versions remain in Git history. The existing Firebase project must be reviewed by the owner for security rules/billing and any reused credentials rotated. Do not assume removing the assets revokes exposed credentials or fixes Firestore rules. Do not probe the database or change project permissions without authorized access.

The update utility attempted a paid third-party AI endpoint; it is not needed for the zero-budget plan. Public links to the legacy admin screen are removed. A future private admin must use verified backend authentication and restrictive Firestore rules or another authorized provider. Do not commit credentials, tokens, analytics identifiers containing secrets, or customer information.

## Hosting
The domain remains registered at Hostinger. Registry expiry is 24 March 2027. Vercel Hobby is non-commercial under its published terms; verify the current plan. For a free commercial setup, evaluate Cloudflare Pages Free and its service terms, static build compatibility and asset limits. Preview on a temporary hosting URL before touching DNS. Preserve all existing MX/TXT/CNAME records and back up DNS. Use the exact provider-specified target, verify TLS and redirects, and preserve rollback. If the current nameservers need to change, do not change them until the complete DNS record inventory and migration plan are verified.

## Release gates
- Successful build and crawlable static HTML with unique metadata and correct sitemap.
- All public route and asset tests pass.
- Contact form only prepares a WhatsApp message; it does not transmit data automatically or claim a lead is stored.
- No payment flows, paid APIs, or new subscriptions.
- No fake pricing, portfolio results, testimonials, or reviews.
- Preview and validate before production, preserve previous commit as rollback.

## Sprint 04 deployment safety
- Pricing and agency partnership content use scoped enquiries, not binding prices or availability. No checkout or payment is activated.
- Contrast and aspect-ratio tools use browser-local calculations. Contact service query values are allowlisted; invalid values are ignored.
- Preserve originals when generating responsive previews. Review the new security headers on a real preview, including external motion embeds and WhatsApp navigation, before production.
- GitHub write authorization is absent at this checkpoint. No production deploy, DNS change, credential rotation, billing change or external social publication has occurred.

## Anonymous conversion events (Release 06)

Cloudflare Pages Functions endpoint: /api/conversion. Only anonymous allowlisted event category and broad site section are accepted; no contact data, enquiry text, uploaded files, URLs, cookies or visitor identifiers are written to the dataset. The hosting provider still handles ordinary request metadata. GPC and DNT are honored by the client. Counts are approximate click events, not unique visitors or completed leads. Public endpoints can receive spoofed traffic, so do not use these as financial records. Static pages bypass the function through _routes.json.

Deploy only after confirming Workers Free and Analytics Engine allowance; never upgrade. In Pages Settings > Bindings > Add > Analytics engine, set variable CONVERSIONS and dataset creativeskroll_conversions for each environment that is to collect events; redeploy. Without the binding the endpoint returns 503 and the normal navigation still works; no client retry. Verify with a controlled test event, then query only aggregate data by blob1 (event), blob2 (site section) using the owner-authorized SQL access. Do not create or expose API tokens in source. See https://developers.cloudflare.com/pages/functions/bindings/ and https://developers.cloudflare.com/analytics/analytics-engine/pricing/.

Rollback: remove the binding or revert release. The click logger must not delay navigation or access input fields.

## 2026-12-07 resources candidate
- Public starter files are static original templates only, with local edits and no filled brief uploads. No credentials or third-party client content. Download telemetry transmits only fixed resource ID and broad device with existing privacy opt-out. Separate count from tool events and actual qualified leads. No DB migration or auth changes.
- Preview must test all five downloads, navigation, mobile layout, and owner dashboard metrics; local HTTP verified exact bytes; local Chromium underlying binary unavailable. Verify noindex response headers on deployed files, actual canonical sitemap, and analytics off for QA. Keep current production rollback point 828f2022927afb2114d26d9ebdd36bda990cc0cf.
- No change to DNS, account permissions, or payments; ₹0 additional costs. GitHub write access not available in current environment; use validated recovery bundle (non-force push to candidate branch) then authenticated PR and preview gate.
