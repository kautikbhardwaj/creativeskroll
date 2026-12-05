#!/usr/bin/env python3
"""Dependency-free, read-only checks of a Creative Skroll build or live site."""
from __future__ import annotations

import argparse
from collections import Counter
import concurrent.futures
from dataclasses import dataclass, field
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.error import HTTPError
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET

BASE = 'https://www.creativeskroll.com'
USER_AGENT = 'CreativeSkroll-SiteHealth/1.0 (read-only site monitoring)'
MAX_BYTES = 5_000_000
MIB = 1024**2
MAX_STATIC_FILE = 25 * MIB
MAX_STATIC_FILES = 20_000


def normalize(url: str) -> str:
    parsed = urlsplit(url)
    path = parsed.path.rstrip('/') or '/'
    return urlunsplit((parsed.scheme.lower(), parsed.netloc.lower(), path, '', ''))


def own(url: str, base: str) -> bool:
    p, b = urlsplit(url), urlsplit(base)
    return p.scheme in ('http', 'https') and p.hostname in {b.hostname, (b.hostname or '').removeprefix('www.')}


def plain(value: str) -> str:
    return ' '.join(value.split())


class Page(HTMLParser):
    def __init__(self, html: str):
        super().__init__(convert_charrefs=True)
        self.titles: list[str] = []
        self.descriptions: list[str] = []
        self.canonicals: list[str] = []
        self.robots: list[str] = []
        self.h1: list[str] = []
        self.links: list[str] = []
        self.schema = 0
        self.schema_errors: list[str] = []
        self.meta: dict[str, list[str]] = {}
        self.assets: set[str] = set()
        self.ids: Counter[str] = Counter()
        self.main_ids: list[str] = []
        self.label_targets: set[str] = set()
        self.controls: list[tuple[str, dict[str, str], bool]] = []
        self.aria_refs: set[str] = set()
        self.lang = ''
        self._label_depth = 0
        self._json_text: list[str] | None = None
        self.images = 0
        self.missing_alt = 0
        self._capture: str | None = None
        self._text: list[str] = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]):
        a = {k.lower(): v or '' for k, v in attrs}
        if a.get('id'):
            self.ids[a['id']] += 1
        if tag == 'html':
            self.lang = a.get('lang', '')
        if tag == 'main':
            self.main_ids.append(a.get('id', ''))
        if tag == 'label':
            self._label_depth += 1
            if a.get('for'):
                self.label_targets.add(a['for'])
        if tag in ('input', 'select', 'textarea') and a.get('type') not in ('hidden', 'submit', 'reset', 'button', 'image'):
            self.controls.append((tag, a, self._label_depth > 0))
        for name in ('aria-labelledby', 'aria-describedby'):
            self.aria_refs.update(a.get(name, '').split())
        # Asset references are checked only if local; external social links/media are not fetched.
        if tag in ('img', 'source', 'video', 'audio', 'script', 'track', 'iframe') and a.get('src'):
            self.assets.add(a['src'])
        if tag in ('img', 'source') and a.get('srcset') and not a['srcset'].startswith('data:'):
            self.assets.update(value.strip().split()[0] for value in a['srcset'].split(',') if value.strip())
        if tag == 'video' and a.get('poster'):
            self.assets.add(a['poster'])
        if tag == 'link' and set(a.get('rel', '').lower().split()) & {'stylesheet', 'icon', 'preload', 'modulepreload', 'manifest', 'apple-touch-icon'} and a.get('href'):
            self.assets.add(a['href'])
        if tag in ('title', 'h1'):
            self._capture, self._text = tag, []
        if tag == 'meta':
            name = a.get('name', '').lower()
            key = name or a.get('property', '').lower()
            if key:
                self.meta.setdefault(key, []).append(a.get('content', ''))
            if key in ('og:image', 'twitter:image') and a.get('content'):
                self.assets.add(a['content'])
            if name == 'description':
                self.descriptions.append(plain(a.get('content', '')))
            if name in ('robots', 'googlebot', 'bingbot'):
                self.robots.append(a.get('content', ''))
        elif tag == 'link' and 'canonical' in a.get('rel', '').lower().split():
            self.canonicals.append(a.get('href', ''))
        elif tag == 'script' and a.get('type', '').lower() == 'application/ld+json':
            self.schema += 1
            self._json_text = []
        elif tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        elif tag == 'img':
            self.images += 1
            if 'alt' not in a:
                self.missing_alt += 1

    def handle_endtag(self, tag: str):
        if tag == 'label':
            self._label_depth = max(0, self._label_depth - 1)
        if tag == 'script' and self._json_text is not None:
            try:
                value = json.loads(''.join(self._json_text))
                if not isinstance(value, (dict, list)):
                    self.schema_errors.append('Expected JSON-LD object or array')
            except ValueError as ex:
                self.schema_errors.append(str(ex))
            self._json_text = None
        if tag == self._capture:
            (self.titles if tag == 'title' else self.h1).append(plain(''.join(self._text)))
            self._capture, self._text = None, []

    def handle_data(self, data: str):
        if self._json_text is not None:
            self._json_text.append(data)
        if self._capture:
            self._text.append(data)


@dataclass
class Results:
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    notes: list[str] = field(default_factory=list)

    def check(self, condition: bool, msg: str):
        if not condition:
            self.errors.append(msg)

    def report(self) -> str:
        lines = ['# Creative Skroll website audit', '', f'**{len(self.errors)} errors · {len(self.warnings)} warnings**']
        for title, messages in [('Notes', self.notes), ('Errors', self.errors), ('Warnings', self.warnings)]:
            if messages:
                lines += ['', f'## {title}', *[f'- {m}' for m in messages]]
        return '\n'.join(lines) + '\n'


def sitemap_urls(xml: str, base: str, results: Results) -> list[str]:
    try:
        root = ET.fromstring(xml)
    except ET.ParseError as ex:
        results.errors.append(f'Invalid sitemap XML: {ex}')
        return []
    results.check(root.tag == '{http://www.sitemaps.org/schemas/sitemap/0.9}urlset', 'Sitemap does not contain an XML sitemap URL set.')
    urls = [plain(e.text or '') for e in root.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    results.check(bool(urls), 'Sitemap contains no URLs.')
    results.check(normalize(base) in {normalize(u) for u in urls}, 'Sitemap omits the homepage.')
    results.check(len(urls) == len({normalize(u) for u in urls}), 'Sitemap contains duplicate canonical URLs.')
    for u in urls:
        p = urlsplit(u)
        results.check(own(u, base) and p.scheme == 'https' and p.netloc == urlsplit(base).netloc and not p.query and not p.fragment,
                      f'Unexpected sitemap URL: {u}')
        results.check(not re.search(r'/(?:admin|update-bot)(?:\.html)?(?:/|$)', p.path), f'Private/admin URL in sitemap: {u}')
    return [u for u in urls if own(u, base) and not re.search(r'/(?:admin|update-bot)(?:\.html)?(?:/|$)', urlsplit(u).path)]


def parse_robots(text: str, base: str, urls: list[str], results: Results):
    rp = RobotFileParser()
    rp.parse(text.splitlines())
    expected = normalize(base + '/sitemap.xml')
    results.check(expected in {normalize(u) for u in (rp.site_maps() or [])}, 'robots.txt does not reference the canonical sitemap.')
    for agent in ('Googlebot', 'Bingbot', 'OAI-SearchBot'):
        for url in urls:
            results.check(rp.can_fetch(agent, url), f'robots.txt blocks {agent} from {url}')


def local_path(dist: Path, url: str) -> Path | None:
    # No SPA fallback: each sitemap URL must have its own pre-rendered document.
    path = unquote(urlsplit(url).path).strip('/')
    if any(part == '..' for part in path.split('/')):
        return None
    if not path:
        candidates = [dist / 'index.html']
    else:
        direct = dist / path
        candidates = [direct, direct / 'index.html', direct.with_suffix('.html')]
    for item in candidates:
        if item.is_file() and item.resolve().is_relative_to(dist.resolve()):
            return item
    return None


def asset_path(dist: Path, url: str) -> Path | None:
    path = unquote(urlsplit(url).path).lstrip('/')
    item = dist / path
    return item if path and item.is_file() and item.resolve().is_relative_to(dist.resolve()) else None


def check_page(url: str, html: str, results: Results) -> Page:
    p = Page(html)
    label = urlsplit(url).path or '/'
    results.check(len(p.titles) == 1 and bool(p.titles[0] if p.titles else ''), f'{label}: requires one populated title.')
    results.check(len(p.descriptions) == 1 and bool(p.descriptions[0] if p.descriptions else ''), f'{label}: requires one populated meta description.')
    results.check(len(p.canonicals) == 1 and bool(p.canonicals) and normalize(p.canonicals[0]) == normalize(url), f'{label}: canonical URL missing or mismatch.')
    results.check(bool(p.h1) and any(p.h1), f'{label}: no readable H1 in initial HTML.')
    results.check(not any(re.search(r'\b(?:noindex|none)\b', value, re.I) for value in p.robots), f'{label}: indexable sitemap page includes a noindex directive.')
    results.check(bool(p.lang), f'{label}: missing document lang.')
    results.check(len(p.main_ids) == 1 and 'main-content' in p.main_ids, f'{label}: expected one main landmark with id main-content.')
    results.check('#main-content' in p.links, f'{label}: missing skip-to-content link.')
    for dup_id, count in p.ids.items():
        results.check(count == 1, f'{label}: duplicate id {dup_id!r} ({count} occurrences).')
    for ref in p.aria_refs | p.label_targets:
        results.check(ref in p.ids, f'{label}: unresolved ARIA/label reference {ref!r}.')
    for tag, attrs, enclosed in p.controls:
        labelled = enclosed or bool(attrs.get('aria-label')) or bool(attrs.get('aria-labelledby')) or attrs.get('id') in p.label_targets
        results.check(labelled, f'{label}: unlabeled {tag} control {attrs.get("name") or attrs.get("id") or attrs.get("type") or "(unnamed)"}.')
    if p.titles:
        for key in ('og:title', 'twitter:title'):
            results.check(p.meta.get(key) == p.titles[:1], f'{label}: {key} missing or differs from page title.')
    if p.descriptions:
        for key in ('og:description', 'twitter:description'):
            results.check([plain(v) for v in p.meta.get(key, [])] == p.descriptions[:1], f'{label}: {key} missing or differs from page description.')
    results.check(len(p.meta.get('og:url', [])) == 1 and normalize(p.meta['og:url'][0]) == normalize(url), f'{label}: og:url missing or differs from canonical.')
    for key in ('og:image', 'twitter:image'):
        results.check(len(p.meta.get(key, [])) == 1 and urlsplit(p.meta[key][0]).scheme == 'https', f'{label}: {key} requires an HTTPS image URL.')
    for schema_error in p.schema_errors:
        results.errors.append(f'{label}: invalid JSON-LD: {schema_error}')
    if len(p.h1) > 1:
        results.warnings.append(f'{label}: multiple H1 headings ({len(p.h1)}).')
    if p.titles and len(p.titles[0]) > 65:
        results.warnings.append(f'{label}: title may be long ({len(p.titles[0])} characters).')
    if p.descriptions and len(p.descriptions[0]) > 175:
        results.warnings.append(f'{label}: meta description may be long ({len(p.descriptions[0])} characters).')
    if not p.schema:
        results.warnings.append(f'{label}: no JSON-LD structured data.')
    if p.missing_alt:
        results.errors.append(f'{label}: {p.missing_alt} of {p.images} images lack an alt attribute.')
    return p


def duplicates(pages: list[tuple[str, Page]], results: Results):
    for field in ('titles', 'descriptions'):
        seen: dict[str, str] = {}
        for url, page in pages:
            for value in getattr(page, field):
                key = value.casefold()
                if key and key in seen and seen[key] != url:
                    results.errors.append(f'Duplicate {field.rstrip("s")}: {seen[key]} and {url}')
                if key:
                    seen[key] = url


def check_homepage_reachability(pages: list[tuple[str, Page]], base: str, results: Results):
    """Detect sitemap-only URLs absent from the navigable, static link graph."""
    by_url = {normalize(url): page for url, page in pages}
    homepage = normalize(base)
    if homepage not in by_url:
        return  # sitemap and static document checks already flag a missing homepage
    reachable: set[str] = set()
    pending = [homepage]
    while pending:
        current = pending.pop()
        if current in reachable:
            continue
        reachable.add(current)
        targets = {normalize(urljoin(current, href)) for href in by_url[current].links}
        pending.extend((targets & by_url.keys()) - reachable)
    for url in sorted(by_url.keys() - reachable):
        results.errors.append(f'{urlsplit(url).path}: sitemap URL not reachable via static links from the homepage.')
    results.notes.append(f'Homepage link graph reaches {len(reachable)} of {len(by_url)} checked sitemap URLs.')


def verify_build(dist: Path, base: str, results: Results):
    results.notes.append(f'Build directory: `{dist}`')
    try:
        urls = sitemap_urls((dist / 'sitemap.xml').read_text(encoding='utf-8'), base, results)
        parse_robots((dist / 'robots.txt').read_text(encoding='utf-8'), base, urls, results)
    except OSError as ex:
        results.errors.append(f'Build audit cannot read sitemap/robots: {ex}')
        return
    verify_assets_and_deployment(dist, base, results)
    verify_redirects(dist, base, urls, results)
    pages = []
    missing_links: set[tuple[str, str]] = set()
    fragments: set[tuple[str, str, str]] = set()
    checked_assets: set[str] = set()
    for url in urls:
        path = local_path(dist, url)
        if path is None:
            results.errors.append(f'No independent static document for {url}')
            continue
        page = check_page(url, path.read_text(encoding='utf-8'), results)
        pages.append((url, page))
        for href in page.links:
            joined = urljoin(url, href)
            if own(joined, base) and not local_path(dist, joined):
                missing_links.add((urlsplit(url).path or '/', urlsplit(joined).path or '/'))
            elif own(joined, base) and urlsplit(joined).fragment:
                fragments.add((urlsplit(url).path or '/', normalize(joined), unquote(urlsplit(joined).fragment)))
        for href in page.assets:
            joined = urljoin(url, href)
            if own(joined, base):
                asset = normalize(joined)
                if asset not in checked_assets:
                    checked_assets.add(asset)
                    results.check(bool(asset_path(dist, asset)), f'{urlsplit(url).path or "/"}: missing local asset {urlsplit(joined).path}.')
    for page, missing in sorted(missing_links):
        results.errors.append(f'{page}: broken internal link {missing}')
    by_url = {normalize(url): page for url, page in pages}
    for source, target, fragment in sorted(fragments):
        if target in by_url and fragment not in by_url[target].ids:
            results.warnings.append(f'{source}: fragment #{fragment} not found in static document {urlsplit(target).path}.')
    duplicates(pages, results)
    check_homepage_reachability(pages, base, results)
    results.notes.append(f'Checked {len(pages)} of {len(urls)} sitemap URLs, their internal links, and {len(checked_assets)} local HTML asset references.')


def verify_assets_and_deployment(dist: Path, base: str, results: Results):
    files = [p for p in dist.rglob('*') if p.is_file()]
    results.check(len(files) <= MAX_STATIC_FILES, f'Build exceeds free-hosting file budget ({len(files)} files; limit {MAX_STATIC_FILES}).')
    total = sum(p.stat().st_size for p in files)
    results.notes.append(f'Static output: {len(files)} files, {total/MIB:.2f} MiB (not an estimate of transfer size).')
    if total > 100 * MIB:
        results.warnings.append('Static output exceeds project-size advisory budget of 100 MiB.')
    for path in files:
        size = path.stat().st_size
        rel = path.relative_to(dist).as_posix()
        results.check(size <= MAX_STATIC_FILE, f'{rel}: exceeds 25 MiB per-file free hosting budget.')
        if path.suffix == '.js' and size > 600 * 1024:
            results.warnings.append(f'{rel}: JavaScript bundle exceeds 600 KiB advisory budget.')
        if path.suffix == '.css':
            if size > 200 * 1024:
                results.warnings.append(f'{rel}: CSS exceeds 200 KiB advisory budget.')
            # Resolve CSS url() references (e.g. bundled webfonts) against stylesheet location.
            for match in re.finditer(r'url\(\s*(?:"([^"]*)"|\'([^\']*)\'|([^)]*?))\s*\)', path.read_text(encoding='utf-8')):
                reference = next((v for v in match.groups() if v is not None), '').strip()
                if not reference or reference.startswith('#'):
                    continue
                joined = urljoin(base + '/' + rel, reference)
                if own(joined, base):
                    results.check(bool(asset_path(dist, joined)), f'{rel}: missing CSS asset {urlsplit(joined).path}.')
    for name in ('404.html', 'admin.html', 'update-bot.html'):
        path = dist / name
        if name != '404.html' and not path.exists():
            continue  # Retired admin URLs need not have placeholders.
        results.check(path.is_file(), f'{name}: missing deployment error page.')
        if not path.is_file():
            continue
        page = Page(path.read_text(encoding='utf-8'))
        results.check(any(re.search(r'\b(?:noindex|none)\b', value, re.I) for value in page.robots), f'{name}: expected noindex directive.')
        if name == '404.html':
            results.check(not page.canonicals, '404.html: should not have an indexable canonical URL.')
    # General deployment checks also detect unsafe catch-all rewrites when
    # called independently of verify_build().
    redirects = dist / '_redirects'
    if redirects.is_file():
        for line in redirects.read_text(encoding='utf-8').splitlines():
            fields = line.strip().split()
            if fields and not fields[0].startswith('#') and len(fields) >= 3:
                results.check(not (fields[0] in ('/*', '/:splat') and fields[2].startswith('200')), '_redirects: broad SPA rewrite would mask genuine 404 responses.')


def verify_redirects(dist: Path, base: str, urls: list[str], results: Results):
    """Protect indexable URLs, static redirect destinations and one-hop legacy migrations."""
    redirects = dist / '_redirects'
    if not redirects.is_file():
        return
    canonical = {normalize(url) for url in urls}
    exact: dict[str, str] = {}
    for number, line in enumerate(redirects.read_text(encoding='utf-8').splitlines(), 1):
        fields = line.strip().split()
        if not fields or fields[0].startswith('#'):
            continue
        if len(fields) not in (2, 3):
            results.errors.append(f'_redirects line {number}: malformed rule.')
            continue
        source, target = fields[:2]
        code = fields[2] if len(fields) == 3 else '302'
        results.check(code in ('200', '301', '302', '303', '307', '308'), f'_redirects line {number}: unsupported status {code}.')
        resolved = urljoin(base + '/', target)
        if target.startswith('/') and '*' not in target and ':' not in target:
            results.check(bool(local_path(dist, resolved)), f'_redirects: target {target} is missing.')
        if '*' in source or ':' in source or not source.startswith('/'):
            continue  # Wildcards are not classified as exact local legacy routes.
        key = normalize(urljoin(base + '/', source))
        if key in exact:
            results.errors.append(f'_redirects: duplicate exact source {source}.')
        if key in canonical:
            results.errors.append(f'_redirects: source {source} conflicts with a canonical sitemap URL.')
        exact[key] = normalize(resolved)
    for source, target in exact.items():
        if target in exact:
            results.errors.append(f'_redirects: redirect chain or loop from {urlsplit(source).path} to {urlsplit(target).path}; use one hop.')
    results.notes.append(f'Validated {len(exact)} exact legacy redirect rules against canonical URLs.')


def get(url: str, base: str) -> tuple[str, str, str]:
    if not own(url, base):
        raise ValueError('Refusing request outside the site domain')
    req = Request(url, headers={'User-Agent': USER_AGENT, 'Accept-Encoding': 'identity'})
    class SameSiteRedirect(HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            if not own(newurl, base):
                raise ValueError('Unexpected redirect outside the site domain')
            return super().redirect_request(req, fp, code, msg, headers, newurl)

    with build_opener(SameSiteRedirect()).open(req, timeout=8) as resp:
        final = resp.geturl()
        if not own(final, base):
            raise ValueError('Unexpected redirect outside the site domain')
        data = resp.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError(f'Response exceeds {MAX_BYTES} bytes')
        return data.decode(resp.headers.get_content_charset() or 'utf-8', errors='replace'), final, resp.headers.get('X-Robots-Tag', '')


def verify_live(base: str, full: bool, limit: int, results: Results):
    try:
        robots, _, _ = get(base + '/robots.txt', base)
        xml, _, _ = get(base + '/sitemap.xml', base)
    except Exception as ex:
        results.errors.append(f'Fetching live robots/sitemap failed: {ex}')
        return
    urls = sitemap_urls(xml, base, results)
    parse_robots(robots, base, urls, results)
    if full and len(urls) > limit:
        # Always include the home page; distribute remaining probes by day across the sitemap.
        from datetime import date
        pool = [u for u in urls if normalize(u) != normalize(base)]
        offset = (date.today().toordinal() * (limit - 1)) % len(pool)
        selection = [base + '/'] + (pool + pool)[offset:offset + limit - 1]
    else:
        selection = urls if full else [base + '/']
    results.notes.append(f'Live sampled pages: {len(selection)} / {len(urls)} sitemap URLs; full static coverage occurs in CI.')
    pages = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as executor:
        probes = {executor.submit(get, url, base): url for url in selection}
        for completed in concurrent.futures.as_completed(probes):
            url = probes[completed]
            try:
                text, final, header = completed.result()
                results.check(normalize(final) == normalize(url), f'{url}: final redirect target differs from sitemap URL: {final}')
                results.check(not re.search(r'\b(?:noindex|none)\b', header, re.I), f'{url}: noindex X-Robots-Tag header.')
                page = check_page(url, text, results)
                pages.append((url, page))
            except Exception as ex:
                results.errors.append(f'{url}: request failed: {ex}')
    duplicates(pages, results)
    if full:
        unknown = base + '/qa-nonexistent-page-check'
        try:
            get(unknown, base)
            results.errors.append(f'{unknown}: expected genuine HTTP 404 but received success.')
        except HTTPError as ex:
            results.check(ex.code == 404, f'{unknown}: expected HTTP 404, received {ex.code}.')
        except Exception as ex:
            results.errors.append(f'{unknown}: 404 check failed: {ex}')


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--base', default=BASE, help='Canonical public host, no trailing slash')
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--dist', type=Path, help='Built output directory; validates all sitemap pages')
    mode.add_argument('--live', action='store_true', help='Check deployed site daily (homepage)')
    mode.add_argument('--live-full', action='store_true', help='Check deployed site weekly (bounded sample)')
    ap.add_argument('--limit', type=int, default=40, help='Maximum weekly live pages (2-40)')
    ap.add_argument('--summary', type=Path, help='Append Markdown to optional GitHub job summary')
    opts = ap.parse_args()
    if not 2 <= opts.limit <= 40:
        ap.error('--limit must be between 2 and 40')
    base = opts.base.rstrip('/')
    results = Results()
    if opts.dist:
        verify_build(opts.dist, base, results)
    else:
        verify_live(base, opts.live_full, opts.limit, results)
    output = results.report()
    print(output)
    if opts.summary:
        with opts.summary.open('a', encoding='utf-8') as handle:
            handle.write(output)
    return int(bool(results.errors))


if __name__ == '__main__':
    sys.exit(main())
