"""Stage the approved aggregate map without copying the research data directory."""
from pathlib import Path
from datetime import datetime, timezone
import argparse
import hashlib
import json
import re
import shutil

SITE = Path(__file__).resolve().parents[1]
RESEARCH = SITE.parent
FORBIDDEN_KEYS = {'project_id', 'card_number', 'media_number', 'transaction_id',
                  'source_row', 'entry_datetime', 'exit_datetime'}


def read_map_data(html):
    match = re.search(r'<script id="map-data" type="application/json">(.*?)</script>', html, re.S)
    if not match:
        raise ValueError('The source must be the generated aggregate Leaflet map.')
    data = json.loads(match.group(1))

    def check(value):
        if isinstance(value, dict):
            if FORBIDDEN_KEYS.intersection(value):
                raise ValueError('Individual trip or rider fields cannot be staged.')
            for child in value.values():
                check(child)
        elif isinstance(value, list):
            for child in value:
                check(child)

    check(data)
    assert data['stations'] and data['months'] and data['tracts']['features']
    return data


def prepare(source_map, logo):
    html = source_map.read_text(encoding='utf-8')
    data = read_map_data(html)
    # Only the dashboard copy hides its old header when embedded.
    embed = '''<script>
if(new URLSearchParams(location.search).get('embed')==='1'){
  const style=document.createElement('style');
  style.id='dashboard-embed-style';
  style.textContent='.app > .header{display:none}.app{min-height:650px;grid-template-rows:minmax(430px,1fr) 182px}@media(max-width:650px){.app{display:block;min-height:0}}';
  document.head.appendChild(style);
}
</script>
'''
    html = html.replace('</head>', embed + '</head>', 1)
    maps, assets = SITE / 'maps', SITE / 'assets'
    maps.mkdir(exist_ok=True)
    assets.mkdir(exist_ok=True)
    target = maps / 'monthly-boarding.html'
    target.write_text(html, encoding='utf-8')
    if logo.resolve() != (assets / 'georgetown-logo.png').resolve():
        shutil.copyfile(logo, assets / 'georgetown-logo.png')
    manifest = {
        'prepared_at_utc': datetime.now(timezone.utc).isoformat(),
        'map': 'maps/monthly-boarding.html',
        'map_sha256': hashlib.sha256(target.read_bytes()).hexdigest(),
        'months': len(data['months']),
        'stops': len(data['stations']),
        'tracts': len(data['tracts']['features']),
        'mapped_trips': sum(c['mapped_trips'] for c in data['coverage']),
        'data_type': 'Aggregate monthly treatment boarding counts by stop and mode.',
        'time_basis': 'America/New_York local time as recorded in the source.',
        'individual_trip_rows_included': False,
    }
    (assets / 'public-asset-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(f'Staged {manifest["months"]} months and {manifest["stops"]:,} stops.')
    print('Only the aggregate map, university logo, and asset manifest were staged.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-map', type=Path,
        default=RESEARCH / 'data/geo_outputs/philadelphia_monthly_leaflet.html')
    parser.add_argument('--logo', type=Path,
        default=SITE / 'assets/georgetown-logo.png')
    args = parser.parse_args()
    prepare(args.source_map, args.logo)
