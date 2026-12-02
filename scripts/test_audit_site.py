"""Small offline regression suite for the dependency-free site audit."""
import importlib.util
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


if __name__ == '__main__':
    unittest.main()
