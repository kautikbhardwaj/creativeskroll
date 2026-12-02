#!/usr/bin/env python3
"""Dependency-free, read-only checks of a Creative Skroll build or live site."""
from __future__ import annotations

import argparse
import concurrent.futures
from dataclasses import dataclass, field
from html.parser import HTMLParser
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urljoin, urlsplit, urlunsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from urllib.robotparser import RobotFileParser
import xml.etree.ElementTree as ET

BASE = 'https://www.creativeskroll.com'
USER_AGENT = 'CreativeSkroll-SiteHealth/1.0 (read-only site monitoring)'
MAX_BYTES = 5_000_000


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
        self.images = 0
        self.missing_alt = 0
        self._capture: str | None = None
        self._text: list[str] = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]):
        a = {k.lower(): v or '' for k, v in attrs}
        if tag in ('title', 'h1'):
            self._capture, self._text = tag, []
        if tag == 'meta':
            name = a.get('name', '').lower()
            if name == 'description':
                self.descriptions.append(plain(a.get('content', '')))
            if name in ('robots', 'googlebot', 'bingbot'):
                self.robots.append(a.get('content', ''))
        elif tag == 'link' and 'canonical' in a.get('rel', '').lower().split():
            self.canonicals.append(a.get('href', ''))
        elif tag == 'script' and a.get('type', '').lower() == 'application/ld+json':
            self.schema += 1
        elif tag == 'a' and a.get('href'):
            self.links.append(a['href'])
        elif tag == 'img':
            self.images += 1
            if 'alt' not in a:
                self.missing_alt += 1

    def handle_endtag(self, tag: str):
        if tag == self._capture:
            (self.titles if tag == 'title' else self.h1).append(plain(''.join(self._text)))
            self._capture, self._text = None, []

    def handle_data(self, data: str):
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
        results.check(not re.search(r'/(?:admin(?:\.html)?|update-bot\.html)(?:/|$)', p.path), f'Private/admin URL in sitemap: {u}')
    return [u for u in urls if own(u, base) and not re.search(r'/(?:admin(?:\.html)?|update-bot\.html)(?:/|$)', urlsplit(u).path)]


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


def check_page(url: str, html: str, results: Results) -> Page:
    p = Page(html)
    label = urlsplit(url).path or '/'
    results.check(len(p.titles) == 1 and bool(p.titles[0] if p.titles else ''), f'{label}: requires one populated title.')
    results.check(len(p.descriptions) == 1 and bool(p.descriptions[0] if p.descriptions else ''), f'{label}: requires one populated meta description.')
    results.check(len(p.canonicals) == 1 and bool(p.canonicals) and normalize(p.canonicals[0]) == normalize(url), f'{label}: canonical URL missing or mismatch.')
    results.check(bool(p.h1) and any(p.h1), f'{label}: no readable H1 in initial HTML.')
    results.check(not any(re.search(r'\b(?:noindex|none)\b', value, re.I) for value in p.robots), f'{label}: indexable sitemap page includes a noindex directive.')
    if len(p.h1) > 1:
        results.warnings.append(f'{label}: multiple H1 headings ({len(p.h1)}).')
    if p.titles and len(p.titles[0]) > 65:
        results.warnings.append(f'{label}: title may be long ({len(p.titles[0])} characters).')
    if p.descriptions and len(p.descriptions[0]) > 175:
        results.warnings.append(f'{label}: meta description may be long ({len(p.descriptions[0])} characters).')
    if not p.schema:
        results.warnings.append(f'{label}: no JSON-LD structured data.')
    if p.missing_alt:
        results.warnings.append(f'{label}: {p.missing_alt} of {p.images} images lack an alt attribute.')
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


def verify_build(dist: Path, base: str, results: Results):
    results.notes.append(f'Build directory: `{dist}`')
    try:
        urls = sitemap_urls((dist / 'sitemap.xml').read_text(encoding='utf-8'), base, results)
        parse_robots((dist / 'robots.txt').read_text(encoding='utf-8'), base, urls, results)
    except OSError as ex:
        results.errors.append(f'Build audit cannot read sitemap/robots: {ex}')
        return
    pages = []
    missing_links: set[tuple[str, str]] = set()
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
    for page, missing in sorted(missing_links):
        results.errors.append(f'{page}: broken internal link {missing}')
    duplicates(pages, results)
    results.notes.append(f'Checked {len(pages)} of {len(urls)} sitemap URLs and their internal links.')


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
