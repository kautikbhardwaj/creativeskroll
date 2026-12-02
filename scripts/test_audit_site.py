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
    return f'<html><head><title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{BASE}{path}"><script type="application/ld+json">{{}}</script></head><body>{body}</body></html>'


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


if __name__ == '__main__':
    unittest.main()
