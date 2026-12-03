# Philadelphia transit dashboard

A static Quarto website with an existing interactive boarding map and a weekday and holiday analysis, plus an empty Time of Day page preview.

## Pages

* Overview contains the monthly Leaflet map, travel type filters, top 15 stops, and timeline.
* Weekday vs Weekend compares average Monday to Sunday trips and daily counts around Thanksgiving, Black Friday, and Christmas. Switch between year and travel type comparisons.
* Time of Day is an empty page for a future analysis.

Time of Day deliberately has no charts or findings yet.

## Architecture

1. Python prepares aggregate boarding counts in the research workspace.
2. `scripts/prepare_public_assets.py` stages only the approved map and logo into this website.
3. Quarto renders the `.qmd` pages and their shared navigation.
4. JavaScript and Leaflet handle audience interactions in the browser.
5. GitHub Actions builds the website and GitHub Pages serves `_site/`.

Opening the website does not run Python or access the original trip files.

## Build and preview

Install Quarto 1.5 or newer and use Python 3.9 or newer. No extra Python packages are needed for the website checks.

```bash
python3 scripts/check_public_site.py --source-only
quarto render
python3 scripts/check_public_site.py
quarto preview --no-browser
```

The repository already includes the aggregate map and logo, so a fresh clone can render without the research data.

To refresh the map after running the research Python pipeline, stage the newly generated HTML:

```bash
python3 scripts/prepare_public_assets.py \
  --source-map /path/to/philadelphia_monthly_leaflet.html \
  --logo /path/to/georgetown-logo.png
quarto render
```

Inside the original research project, run `.venv-geo/bin/python pipeline/build_dashboard.py` from the project root to regenerate and stage the map together. The local generator and editable template live in `pipeline/`. Geographic inputs and matched trip records remain in `data/`. The staging script defaults to the existing dashboard logo, so the PNG has a single editable source.

## Edit the interface

* `_quarto.yml` defines the page list and navigation.
* The three `.qmd` files define page content.
* `assets/dashboard.css` controls the shared layout and appearance.
* `assets/dashboard.js` adapts the embedded map to the dashboard shell.
* `maps/monthly-boarding.html` is the prepared map, not its editable source template. Edit `pipeline/templates/monthly_leaflet.html` in the research workspace and regenerate it before staging an update.

## Publish to GitHub Pages

Repository: https://github.com/jc3482/philly-transit-dashboard

In Settings, Pages, set the publishing source to GitHub Actions. The workflow in `.github/workflows/publish.yml` builds and deploys on pushes to `main`, or when run manually.

Expected URL after a successful deployment: https://jc3482.github.io/philly-transit-dashboard/

The workflow only renders the prepared public website. It does not run the research preprocessing or need access to private data.

## Data boundary

Only aggregate counts, stop locations, tract boundaries, and public visual assets are included. Individual trip rows, rider IDs, card numbers, notebooks, and the research data directory are not part of this repository or deployment. Browser data remain downloadable by visitors. The staging check detects individual trip fields but is not a substitute for the project's disclosure review.

The standalone map still works separately. This website uses multiple files and should be shared by URL or as the complete rendered `_site/` directory.

## Weekday and holiday data

`assets/weekday-weekend-data.js` contains only daily trip counts by mode and calendar metadata. In the research workspace, `pipeline/build_weekday_weekend.py` generates it from the matched trip records and reconciles every monthly mode total against the Overview map. `pipeline/build_dashboard.py` refreshes both analyses.

The weekday chart averages observed dates rather than summing unequal numbers of weekdays. Holiday windows cover seven days before and after the actual holiday. Missing dates stay missing. The named holiday exclusion only removes Thanksgiving, Black Friday, and Christmas. Local New York timestamps are used as recorded. No UTC conversion is applied.

## Private traffic statistics

`assets/analytics.js` loads Cloudflare Web Analytics on the public dashboard only, once its public site token is configured. The shared footer includes it on all three outer pages. The standalone map and its iframe are not instrumented. Local previews are excluded. Hosting stays on GitHub Pages.

Register `jc3482.github.io` in Cloudflare Web Analytics and copy the public token from its installation snippet into `assets/analytics.js`. This token belongs in browser code; do not use a Cloudflare account API token. View Visits and Page views by date and path in your Cloudflare account. No public counter is shown. Visits follow Cloudflare's definition and are not an exact count of distinct people. The first metrics appear only after the configured site is deployed and visited.
