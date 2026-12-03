"""Check aggregate assets and local links before publishing the dashboard."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import argparse
import hashlib
import json
from prepare_public_assets import read_map_data

SITE = Path(__file__).resolve().parents[1]
PAGES = ['index.html', 'weekday-weekend.html', 'time-of-day.html']


class LocalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in {'a', 'link', 'script', 'img', 'iframe'}:
            value = attrs.get('href') if tag in {'a', 'link'} else attrs.get('src')
            if value:
                self.links.append(value)


def check(source_only=False):
    manifest = json.loads((SITE / 'assets/public-asset-manifest.json').read_text())
    source = SITE / manifest['map']
    assert hashlib.sha256(source.read_bytes()).hexdigest() == manifest['map_sha256']
    data = read_map_data(source.read_text())
    assert sum(c['mapped_trips'] for c in data['coverage']) == manifest['mapped_trips']
    assert not manifest['individual_trip_rows_included']
    daily_script = (SITE / 'assets/weekday-weekend-data.js').read_text()
    prefix = 'window.weekdayWeekendData = '
    assert daily_script.startswith(prefix) and daily_script.endswith(';\n')
    daily = json.loads(daily_script[len(prefix):-2])
    assert not daily['meta']['individual_trip_rows_included']
    assert len({d['date'] for d in daily['days']}) == len(daily['days'])
    assert all(set(d) == {'date', 'year', 'weekday', 'counts', 'holiday'} for d in daily['days'])
    assert sum(sum(d['counts'].values()) for d in daily['days']) == manifest['mapped_trips']
    for key, totals in data['mode_totals'].items():
        for month, total in zip(data['months'], totals):
            assert sum(d['counts'].get(key, 0) for d in daily['days'] if d['date'].startswith(month)) == total
    if source_only:
        print('Public assets contain aggregate counts and no individual trip fields.')
        return
    output = SITE / '_site'
    for page in PAGES:
        file = output / page
        assert file.is_file(), f'Missing page: {page}'
        html = file.read_text()
        assert 'navbar' in html and 'assets/dashboard.js' in html
    assert not (output / 'methods-data.html').exists(), 'Removed page remains in the build output'
    for file in output.rglob('*.html'):
        parser = LocalLinks()
        parser.feed(file.read_text())
        for link in parser.links:
            url = urlsplit(link)
            if url.scheme or url.netloc or not url.path:
                continue
            path = unquote(url.path)
            assert not path.startswith('/'), f'Use project-relative links: {link}'
            target = (file.parent / path).resolve()
            assert target.is_relative_to(output.resolve()), f'Link leaves the website: {link}'
            assert target.exists(), f'Broken link in {file.name}: {link}'
    assert not list(output.rglob('*.csv'))
    assert not list(output.rglob('*.csv.gz'))
    assert not list(output.rglob('*.ipynb'))
    print('Three pages, local links, logo, and aggregate map passed publication checks.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-only', action='store_true')
    check(parser.parse_args().source_only)
