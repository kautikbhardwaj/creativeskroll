# Zero-cost deployment, cutover and rollback runbook

**Scope:** Creative Skroll (`https://www.creativeskroll.com`), GitHub `kautikbhardwaj/creativeskroll`, Hostinger-registered existing domain, currently hosted with Vercel. Maintain zero additional fixed cost through 1 April 2027. Registration expiry verified against registry: 24 March 2027; renewal is a separate existing-domain expense. Verify the actual renewal setting and owner plan well before expiry.

## 1. Source control and access

Use the existing repository; preserve its visibility and default branch. Candidate development branch: `growth/zero-cost-foundation`. Baseline original commit: `8844996`. Do not overwrite unrelated changes, store account passwords/OAuth tokens in source, or force-push. GitHub read access may work publicly while write access remains unauthorized.

After owner authorizes the necessary least-privilege repository access (write contents/PR; workflow permission if required to edit `.github/workflows`), verify:

```sh
git remote -v
git fetch origin
git status --short
git log --oneline --decorate -5
```

If upstream advanced, integrate without destructive resets and rerun tests. Review changed files including workflow definitions and retired admin files. Run the commands and checklist in `QA_RUNBOOK.md`. Push only the tested candidate branch, open a PR to the actual default branch, use provider preview deployment, and keep the previous verified commit and deployment ID for rollback. Do not bypass required checks or change account/security permissions just to make deployment work.

## 2. Hosting eligibility is a release gate

Vercel Hobby's terms restrict it to non-commercial personal use. Verify the actual account tier and applicable terms before deploying commercial growth/monetization changes. Do not upgrade Vercel automatically. If hosting is not eligible within the zero-cost constraint, a viable alternative is **Cloudflare Pages Free**, subject to its current service terms, repository/build compatibility and resource limits. Cloudflare account creation/GitHub authorization may require a one-time owner interaction; do not silently make account changes. Retain Hostinger registrar and existing domain.

Refer to [Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines), [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) and [Pages limits](https://developers.cloudflare.com/pages/platform/limits/). Verify limits and commercial eligibility before selecting a free tier. Do not add payment details or enable paid add-ons; do not interpret a provider trial as an ongoing free plan.

## 3. Prepare candidate Cloudflare Pages deployment without DNS changes

If Cloudflare Pages Free is suitable/authorized:

1. Connect only the authorized existing GitHub repository to a Pages project. Prefer a branch-specific preview, not public production cutover. Avoid granting unnecessary access to other repositories.
2. Framework: Vite / static site. Repository root: `/` (the repo root); build command `npm run build`; build output directory `dist`; use a currently supported Node 22+ build runtime. The build itself performs Vite client build, SSR build and prerenders every public route. **Do not deploy `dist-ssr`, source code or node_modules.** No environment secret should be needed for this static release.
3. Verify log includes `Generated sitemap for ... indexable pages`. `dist` includes `_redirects`, `_headers`, `404.html`, `robots.txt`, `sitemap.xml`, route HTML and bundled assets. Do not add `/* /index.html 200` fallback; it masks real 404 responses and spoils crawlability.
4. Use the provider's temporary preview URL. Ensure it is owner-protected or marked `noindex` using provider-supported preview behavior; do not allow preview URLs to compete for indexing. No DNS modifications at this stage.
5. Follow interactive QA checklist. Directly test expected HTTP statuses in the candidate environment (set `PREVIEW` to provider-issued origin, without trailing slash):

```sh
curl -fsS "$PREVIEW/" >/dev/null
curl -fsS "$PREVIEW/about" >/dev/null
curl -fsS "$PREVIEW/services/logo-design" >/dev/null
curl -fsS "$PREVIEW/contact" >/dev/null
curl -fsS "$PREVIEW/sitemap.xml" | head
curl -fsSI "$PREVIEW/robots.txt"
curl -sS -o /dev/null -w '%{http_code}\n' "$PREVIEW/hire"  # expect 301
curl -sS -o /dev/null -w '%{http_code}\n' "$PREVIEW/qa-nonexistent-page-check"  # expect 404
```

Provider preview can be protected/authenticated; use authorized browser access or provider-supported preview tooling if anonymous curl is denied. The ordinary `--live` audit expects the production host/canonical URLs and is not a replacement for preview checks. Record preview URL, commit, build result, QA results and exact deployment ID. Keep the existing production site untouched until the candidate is good.

## 4. DNS inventory and planned cutover (only after verified authorization)

Before any DNS changes, the domain owner must authorize the exact cutover. Inventory the authoritative nameservers, all DNS records and TTL values (A, AAAA, CNAME, MX, TXT/SPF/DKIM/DMARC, certificate/verification records, CAA, and any subdomains). Save a private backup with timezone/date and the previous signed-in provider/account, record IDs, and old values. Do not put private account details or unrelated DNS data in the public GitHub repository.

Canonical production host remains `www.creativeskroll.com`. The bare apex must redirect to the canonical host over HTTPS; neither duplicate host should serve separately indexable pages. Cloudflare Pages supports an external DNS provider for a subdomain by creating the provider-issued CNAME after adding that custom domain in Pages; an apex custom domain requires Cloudflare nameservers. Follow the provider's exact assigned names/targets, not guessed records. If an external-DNS `www` cutover cannot simultaneously preserve a proper HTTPS apex redirect, plan an authenticated full-zone migration with a complete record inventory instead of improvising. See [Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/). Do not change registrar ownership or transfer the domain.

- Verify SSL readiness, redirects, and free-plan availability first. Lower TTL safely beforehand when provider supports it; allow the old TTL to elapse. Record the exact old values. Retain old deployment and host account for rollback; do not delete or disconnect the old provider until stable cutover and an owner-approved decommission.
- Update only intended domain-routing records using exact provider instructions. Preserve email, verification and all unrelated records. When changing nameservers, mirror all necessary DNS records first; validate DNSSEC state and mail DNS before change. This can affect email, certificate issuance and unrelated subdomains, so no unaudited nameserver changes.
- Monitor propagation. Confirm `www` and apex DNS, HTTPS certificate, canonical redirects, homepage and nested clean routes, static assets and real 404 from independent resolvers/devices. Validate email service still works through authorized owner checks; never send test emails without approval.

## 5. Production verification and growth onboarding

Post-cutover (once the public hostname resolves to the intended deployment):

```sh
python3 scripts/audit-site.py --live-full --limit 40
curl -fsSIL https://www.creativeskroll.com/
curl -fsSIL https://creativeskroll.com/
```

Expect homepage 200, bare apex redirect to HTTPS `www`, legacy routes redirected to relevant published targets, nested clean URLs 200, unknown route 404, correct canonical tags and sitemap. Check retired `/admin` and `/update-bot` are not interactive and cannot expose credentials; robots and `X-Robots-Tag` are not security controls.

After authorized merge to the default branch, check GitHub Actions CI and scheduled monitor status. If authorized access to Search Console/Bing is available, verify site ownership (keep existing verification records), submit **production** sitemap, inspect representative service/portfolio/blog URLs and review indexing reports over subsequent weeks. Confirm Google Analytics IDs and privacy/consent approach before installing anything; no fake account IDs or paid tracking. Preserve the business's ownership and do not change account permissions independently.

## 6. Rollback and escalation

Trigger rollback for verified production regressions: site unavailable after deployment, broken essential route/assets, wrong canonical or broad noindex, sustained HTTP 5xx/soft-404 responses, lost domain/email routing or critical exposure. Confirm from independent observation: one runner timeout is not proof of outage.

- **Code/build rollback:** use provider's previous verified deployment/rollback capability where supported; record deployment ID and commit. Revert the offending change in Git with a new commit/PR so repository and production reflect reality. Do not force-push or reset unrelated work.
- **DNS rollback:** restore the exact old record values/TTL or previous nameservers from the private pre-change backup, only after validating what will be affected. Recheck DNS, HTTPS, mail records and production URL after TTL propagation. Preserve all unrelated records; do not erase the zone.
- **Security:** old admin credentials remain in Git history and may have been exposed. Removing current HTML does not revoke them or secure a database. Rotate reused secrets via the actual owner-controlled accounts and audit Firebase rules/usage during an authorized security review. Do not enable the old admin tools as a rollback shortcut, do not erase Git history without an explicit incident plan, and do not probe private databases.
- Document failure evidence, exact reverted changes, status, affected users, next correction and verification in the private operations record. Continue independent safe work.

## Current gate status

- Existing repository is read-accessible; the local feature branch is the candidate. Write permission, production hosting/account tier, preview, DNS cutover, and search-account authorization are not assumed completed.
- Latest local audit results belong to the release checkpoint, not production. Rebuild and rerun all checks on the exact candidate commit before deployment.
- No payment, domain transfer, new paid subscription, changed DNS records or production hosting switch is authorized merely by this runbook.
