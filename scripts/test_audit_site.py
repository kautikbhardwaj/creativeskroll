"""Small offline regression suite for the dependency-free site audit."""
import importlib.util
import json
import re
from pathlib import Path
import sys
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('audit_site', Path(__file__).with_name('audit-site.py'))
audit = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = audit
spec.loader.exec_module(audit)

BASE = audit.BASE


def html(path, title='Test', desc='Useful description', body='<h1>Useful heading</h1>'):
    return f'''<html lang="en"><head><title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{BASE}{path}">
    <meta property="og:title" content="{title}"><meta name="twitter:title" content="{title}">
    <meta property="og:description" content="{desc}"><meta name="twitter:description" content="{desc}">
    <meta property="og:url" content="{BASE}{path}"><meta property="og:image" content="{BASE}/social.png"><meta name="twitter:image" content="{BASE}/social.png">
    <script type="application/ld+json">{{}}</script></head><body><a href="#main-content">Skip to content</a><main id="main-content">{body}</main></body></html>'''


def sitemap(paths):
    return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{BASE}{p}</loc></url>' for p in paths) + '</urlset>'


class AuditTests(unittest.TestCase):
    def test_normalize(self):
        self.assertEqual(audit.normalize(BASE + '/about/?x=1'), BASE + '/about')

    def test_good_static_build(self):
        with tempfile.TemporaryDirectory() as work:
            dist = Path(work)
            (dist / 'about').mkdir()
            (dist / 'index.html').write_text(html('/', body='<h1>Home</h1><a href="/about/">About</a>'))
            (dist / 'about' / 'index.html').write_text(html('/about', title='About', desc='About the studio'))
            (dist / 'sitemap.xml').write_text(sitemap(['/', '/about']))
            (dist / 'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n')
            (dist / '404.html').write_text('<meta name="robots" content="noindex"><h1>Not found</h1>')
            (dist / 'social.png').write_bytes(b'placeholder for fixture')
            result = audit.Results()
            audit.verify_build(dist, BASE, result)
            self.assertFalse(result.errors, result.report())

    def test_spa_fallback_is_not_a_static_page(self):
        with tempfile.TemporaryDirectory() as work:
            dist = Path(work)
            (dist / 'index.html').write_text(html('/'))
            self.assertIsNone(audit.local_path(dist, BASE + '/not-rendered'))

    def test_homepage_reachability_rejects_disconnected_cycle(self):
        pages = [
            (BASE + '/', audit.Page(html('/', body='<h1>Home</h1><a href="/about?ref=nav">About</a>'))),
            (BASE + '/about', audit.Page(html('/about', body='<h1>About</h1><a href="/contact#main-content">Contact</a>'))),
            (BASE + '/contact', audit.Page(html('/contact'))),
            (BASE + '/orphan', audit.Page(html('/orphan', body='<h1>Orphan</h1><a href="/orphan-2">Second</a>'))),
            (BASE + '/orphan-2', audit.Page(html('/orphan-2', body='<h1>Second</h1><a href="/orphan">First</a>'))),
        ]
        result = audit.Results()
        audit.check_homepage_reachability(pages, BASE, result)
        self.assertEqual(len(result.errors), 2, result.report())
        self.assertTrue(any('/orphan:' in error for error in result.errors))
        self.assertTrue(any('/orphan-2:' in error for error in result.errors))
        self.assertIn('3 of 5', result.notes[0])

    def test_bad_metadata_is_flagged(self):
        result = audit.Results()
        audit.check_page(BASE + '/', '<title>Page</title><meta name="robots" content="noindex">', result)
        self.assertTrue(any('canonical' in e for e in result.errors))
        self.assertTrue(any('noindex' in e for e in result.errors))
        self.assertTrue(any('H1' in e for e in result.errors))

    def test_crawler_block_detected(self):
        result = audit.Results()
        audit.parse_robots(f'User-agent: OAI-SearchBot\nDisallow: /\nSitemap: {BASE}/sitemap.xml\n', BASE, [BASE + '/'], result)
        self.assertTrue(any('OAI-SearchBot' in e for e in result.errors))

    def test_sitemap_rejects_external_urls(self):
        result = audit.Results()
        urls = audit.sitemap_urls(sitemap(['/']).replace('</urlset>', '<url><loc>https://example.com/</loc></url></urlset>'), BASE, result)
        self.assertEqual(urls, [BASE + '/'])
        self.assertTrue(result.errors)

    def test_sitemap_excludes_legacy_admin(self):
        result = audit.Results()
        urls = audit.sitemap_urls(sitemap(['/', '/admin.html', '/update-bot']), BASE, result)
        self.assertEqual(urls, [BASE + '/'])
        self.assertEqual(len(result.errors), 2)

    def test_accessibility_invariants(self):
        result = audit.Results()
        audit.check_page(BASE + '/', html('/', body='<h1>Heading</h1><input name="email"><img src="/x.png"><p id="duplicate">A</p><div id="duplicate" aria-labelledby="lost">B</div>'), result)
        self.assertTrue(any('unlabeled input' in e for e in result.errors))
        self.assertTrue(any('lack an alt' in e for e in result.errors))
        self.assertTrue(any('duplicate id' in e for e in result.errors))
        self.assertTrue(any('unresolved ARIA' in e for e in result.errors))

    def test_accessible_form_controls(self):
        result = audit.Results()
        audit.check_page(BASE + '/', html('/', body='<h1>Heading</h1><label>Your name <input name="name"></label><label for="email">Your email</label><input id="email"><input type="hidden"><input aria-label="Telephone"><img src="/decorative.png" alt="">'), result)
        self.assertFalse(result.errors, result.report())

    def test_invalid_schema_and_social_metadata(self):
        result = audit.Results()
        audit.check_page(BASE + '/', html('/').replace('{}', '{broken').replace('property="og:title" content="Test"', 'property="og:title" content="Other"'), result)
        self.assertTrue(any('invalid JSON-LD' in e for e in result.errors))
        self.assertTrue(any('og:title' in e for e in result.errors))

    def test_asset_checks_avoid_css_data_uri_false_positive(self):
        with tempfile.TemporaryDirectory() as work:
            dist = Path(work)
            (dist / '404.html').write_text('<meta name="robots" content="noindex">')
            (dist / 'style.css').write_text('body{background:url("data:image/svg+xml,<svg filter=\'url(%23id)\'/>")} img{background:url("font.woff2")}')
            result = audit.Results()
            audit.verify_assets_and_deployment(dist, BASE, result)
            self.assertEqual(len(result.errors), 1, result.report())
            self.assertIn('font.woff2', result.errors[0])

    def test_spa_rewrite_rejected(self):
        with tempfile.TemporaryDirectory() as work:
            dist = Path(work)
            (dist / '404.html').write_text('<meta name="robots" content="noindex">')
            (dist / 'index.html').write_text(html('/'))
            (dist / '_redirects').write_text('/* /index.html 200')
            result = audit.Results()
            audit.verify_assets_and_deployment(dist, BASE, result)
            self.assertTrue(any('SPA rewrite' in e for e in result.errors))

    def test_redirect_collision_chain_and_missing_target(self):
        with tempfile.TemporaryDirectory() as work:
            dist = Path(work)
            (dist / 'index.html').write_text(html('/'))
            (dist / 'about.html').write_text(html('/about'))
            (dist / '_redirects').write_text('/about / 301\n/old /about 301\n/old / 301\n/none /missing 301\n/loop /loop 301\n')
            result = audit.Results()
            audit.verify_redirects(dist, BASE, [BASE + '/', BASE + '/about'], result)
            for reason in ('canonical sitemap', 'duplicate exact source', 'target /missing is missing', 'chain or loop'):
                self.assertTrue(any(reason in error for error in result.errors), result.report())

    def test_redirect_valid_legacy_rules(self):
        with tempfile.TemporaryDirectory() as work:
            dist = Path(work)
            (dist / 'about.html').write_text(html('/about'))
            (dist / '_redirects').write_text('# Legacy\n/old /about 301\n/older /about 301\n')
            result = audit.Results()
            audit.verify_redirects(dist, BASE, [BASE + '/about'], result)
            self.assertFalse(result.errors, result.report())
            self.assertIn('2 exact legacy redirect rules', result.notes[0])


# CI runs this after npm run build. Checking generated HTML (not source text)
# catches missing routes, accidental noindex, and absent directory links.
class GeneratedToolSeoTests(unittest.TestCase):
    dist = Path(__file__).resolve().parents[1] / 'dist'
    tool_paths = (
        '/image-compressor', '/image-format-converter', '/square-image-maker',
        '/reel-size-maker', '/bulk-image-resizer', '/image-resizer',
        '/youtube-thumbnail-resizer', '/photo-signature-resizer', '/image-watermark-maker',
        '/image-dpi-calculator', '/photo-collage-maker', '/favicon-generator',
        '/gradient-generator', '/image-cropper', '/image-blur-pixelation',
        '/image-color-picker', '/color-code-converter', '/image-to-pdf',
        '/font-pairing-generator', '/aspect-ratio-calculator', '/bulk-image-format-converter',
        '/social-banner-maker', '/bulk-image-compressor', '/image-grayscale-converter',
        '/business-card-maker', '/color-palette-generator', '/color-contrast-checker',
        '/social-image-size-planner',
    )

    def setUp(self):
        if not (self.dist / 'sitemap.xml').is_file():
            self.skipTest('Build first with npm run build to verify generated tool pages.')

    def test_tools_are_in_sitemap_and_discoverable(self):
        result = audit.Results()
        urls = audit.sitemap_urls((self.dist / 'sitemap.xml').read_text(), BASE, result)
        self.assertFalse(result.errors, result.report())
        directory = audit.local_path(self.dist, BASE + '/tools')
        self.assertIsNotNone(directory, 'Missing standalone tool directory')
        hub = audit.Page(directory.read_text())
        self.assertTrue(set(self.tool_paths).issubset(hub.links), 'Tool directory omits a dedicated tool link')
        home = audit.Page((self.dist / 'index.html').read_text())
        self.assertIn('/tools', home.links, 'Homepage needs a crawlable tools hub link')
        self.assertTrue({'/youtube-thumbnail-resizer', '/photo-signature-resizer'}.issubset(home.links), 'Homepage omits featured new tools')
        for path in self.tool_paths:
            with self.subTest(path=path):
                self.assertIn(BASE + path, urls, 'Tool must be discoverable in sitemap')
                self.assertIsNotNone(audit.local_path(self.dist, BASE + path), 'Tool must have a standalone HTML file')

    def test_generated_tool_seo_and_structured_data(self):
        all_pages = []
        for path in self.tool_paths:
            with self.subTest(path=path):
                file = audit.local_path(self.dist, BASE + path)
                self.assertIsNotNone(file)
                markup = file.read_text()
                result = audit.Results()
                page = audit.check_page(BASE + path, markup, result)
                self.assertFalse(result.errors, result.report())
                self.assertIn('/tools', page.links, 'Tool needs a crawlable link back to the directory')
                self.assertEqual(len(page.h1), 1)
                social_images = {
                    '/youtube-thumbnail-resizer': '/assets/pinterest/youtube-thumbnail-resizer.png',
                    '/image-compressor': '/assets/pinterest/image-compressor.png',
                }
                if path in social_images:
                    image_url = BASE + social_images[path]
                    self.assertEqual(page.meta.get('og:image'), [image_url])
                    self.assertEqual(page.meta.get('twitter:image'), [image_url])
                    self.assertIsNotNone(audit.local_path(self.dist, image_url))
                all_pages.append((BASE + path, page))
                script = re.search(r'<script[^>]*id="page-structured-data"[^>]*>(.*?)</script>', markup, re.S)
                self.assertIsNotNone(script)
                schema = json.loads(script.group(1))
                app = next((item for item in schema if item.get('@type') == 'WebApplication'), None)
                self.assertIsNotNone(app)
                self.assertEqual(app['url'], BASE + path)
                self.assertTrue(app['isAccessibleForFree'])
                self.assertEqual(app['offers']['price'], 0)
                self.assertNotIn('review', app)
                self.assertNotIn('aggregateRating', app)
                breadcrumb = next((item for item in schema if item.get('@type') == 'BreadcrumbList'), None)
                self.assertIsNotNone(breadcrumb)
                self.assertEqual([item['item'] for item in breadcrumb['itemListElement']], [BASE + '/', BASE + '/tools', BASE + path])
        result = audit.Results()
        audit.duplicates(all_pages, result)
        self.assertFalse(result.errors, result.report())


class RecoveredSearchIntentTests(unittest.TestCase):
    root = Path(__file__).resolve().parents[1]
    dist = root / 'dist'
    guide = '/blog/youtube-thumbnail-design-cost-india-2026'
    menu_old = '/blog/restaurant-menu-design'
    menu_new = '/services/restaurant-menu-design'

    def test_redirects_match_on_both_hosts(self):
        rules = dict((source, target) for source, target, status in
                     (line.split() for line in (self.root / 'public/_redirects').read_text().splitlines()
                      if line.strip() and not line.startswith('#')) if status == '301')
        vercel = {rule['source']: rule['destination']
                  for rule in json.loads((self.root / 'vercel.json').read_text())['redirects']
                  if rule.get('permanent') is True}
        self.assertEqual(rules, vercel)
        self.assertEqual(rules[self.menu_old], self.menu_new)
        self.assertNotIn(self.menu_new, rules, 'Menu replacement must resolve in one hop')
        self.assertNotIn(self.guide, rules, 'Restored canonical must not be redirected')
        self.assertEqual(rules['/blog/packaging-design-cost-india-2026'], '/pricing')
        self.assertEqual(rules['/blog/logo-design-process-explained'], '/services/logo-design')
        for obsolete in ['/blog/graphic-design-trends-india-2025', '/wedding-invitation-designer-jaipur']:
            self.assertNotIn(obsolete, rules, 'No equivalent content: retain genuine 404')

    def test_recovered_destinations_answer_legacy_intent(self):
        if not (self.dist / 'sitemap.xml').is_file():
            self.skipTest('Build first with npm run build.')
        self.assertIn('What determines packaging design cost?', (self.dist / 'pricing.html').read_text())
        self.assertIn('What is the logo design process?', (self.dist / 'services/logo-design.html').read_text())


    def test_youtube_article_and_conversion_links(self):
        if not (self.dist / 'sitemap.xml').is_file():
            self.skipTest('Build first with npm run build.')
        result = audit.Results()
        urls = audit.sitemap_urls((self.dist / 'sitemap.xml').read_text(), BASE, result)
        self.assertFalse(result.errors, result.report())
        self.assertIn(BASE + self.guide, urls)
        self.assertNotIn(BASE + self.menu_old, urls)
        self.assertIn(BASE + self.menu_new, urls)
        article_file = audit.local_path(self.dist, BASE + self.guide)
        self.assertIsNotNone(article_file)
        markup = article_file.read_text()
        article = audit.check_page(BASE + self.guide, markup, result)
        self.assertFalse(result.errors, result.report())
        self.assertEqual(article.canonicals, [BASE + self.guide])
        self.assertIn('/services/youtube-thumbnail-design', article.links)
        self.assertIn('/contact?service=youtube-thumbnail-design', article.links)
        self.assertIn('/youtube-thumbnail-resizer', article.links)
        for path in ('/blog', '/services/youtube-thumbnail-design', '/youtube-thumbnail-resizer'):
            page = audit.Page(audit.local_path(self.dist, BASE + path).read_text())
            self.assertIn(self.guide, page.links, path)
        schema_script = re.search(r'<script[^>]*id="page-structured-data"[^>]*>(.*?)</script>', markup, re.S)
        self.assertIsNotNone(schema_script)
        schemas = json.loads(schema_script.group(1))
        article_schema = next((item for item in schemas if item.get('@type') == 'Article'), None)
        self.assertIsNotNone(article_schema)
        self.assertIn('Prepared by Creative Skroll', markup)
        self.assertIn('href="/about"', markup)
        self.assertEqual(article_schema['author'], {'@id': BASE + '/#organization'})
        webpage = next((item for item in schemas if item.get('@type') == 'WebPage'), None)
        self.assertIsNotNone(webpage)
        self.assertEqual(webpage['url'], BASE + self.guide)
        self.assertEqual(article_schema['mainEntityOfPage'], {'@id': webpage['@id']})


class InternationalEnquiryTests(unittest.TestCase):
    dist = Path(__file__).resolve().parents[1] / 'dist'
    path = '/international-graphic-design'

    def test_international_page_discoverable_and_truthful(self):
        if not (self.dist / 'sitemap.xml').is_file():
            self.skipTest('Build first with npm run build.')
        result = audit.Results()
        urls = audit.sitemap_urls((self.dist / 'sitemap.xml').read_text(), BASE, result)
        self.assertIn(BASE + self.path, urls)
        for path in ('/', '/services', '/pricing', '/agency-partnerships', '/contact'):
            self.assertIn(self.path, audit.Page(audit.local_path(self.dist, BASE + path).read_text()).links)
        markup = audit.local_path(self.dist, BASE + self.path).read_text()
        page = audit.check_page(BASE + self.path, markup, result)
        self.assertFalse(result.errors, result.report())
        self.assertEqual(page.canonicals, [BASE + self.path])
        self.assertIn('/contact?scope=international', page.links)
        for slug in ('brand-identity', 'social-media-design', 'print-packaging', 'motion-graphics', 'monthly-design-support', 'white-label'):
            self.assertIn('/contact?scope=international&service=' + slug, page.links)
        schema = json.loads(re.search(r'<script[^>]*id="page-structured-data"[^>]*>(.*?)</script>', markup, re.S).group(1))
        service = next(item for item in schema if item['@type'] == 'Service')
        self.assertEqual(service['areaServed'], 'Worldwide')
        self.assertEqual(service['provider'], {'@id': BASE + '/#organization'})
        self.assertNotIn('offers', service)
        self.assertIn('Creative Skroll is based in Jaipur, India', markup)
        self.assertNotIn('hreflang=', markup)


if __name__ == '__main__':
    unittest.main()
