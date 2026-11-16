# PublicEye Setup Guide

A step-by-step guide for organizers running PublicEye for the first time.

---

## Quick start (5 minutes)

```bash
git clone <repo-url>
cd publiceye
bash setup.sh          # installs everything and runs a demo
make serve             # preview at http://localhost:8000
```

If anything fails during `setup.sh`, see the manual setup section below.

---

## What you need

| Requirement | Notes |
|-------------|-------|
| Python 3.10+ | Check: `python3 --version` |
| ~5 GB disk space | For the AI model |
| Internet connection | Only for first-time setup and camera data fetches |
| A laptop you control | Runs everything offline after first setup |

---

## Option A: Native setup (recommended for most organizers)

### 1. Install dependencies

```bash
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium --with-deps
```

### 2. Install Ollama (the local AI engine)

**macOS**: `brew install ollama` or download from https://ollama.com

**Linux**: `curl -fsSL https://ollama.com/install.sh | sh`

Then start it: `ollama serve` (keep this terminal open, or run it as a background service)

### 3. Download the AI model

```bash
ollama pull qwen2.5:3b-instruct
```

This downloads ~2 GB once. After that it runs fully offline.

### 4. Run the demo

```bash
make demo              # runs the full pipeline on synthetic data
make serve             # open http://localhost:8000 to see the result
```

---

## Option B: Docker setup

```bash
docker compose up --build
```

This starts:
- **app** container: Python + all dependencies
- **ollama** container: local AI engine (pulls the model automatically on first run)

To run a command inside the container:

```bash
docker compose run app make demo
docker compose run app make check
```

Preview the site:
```bash
docker compose up site
# open http://localhost:8000
```

---

## Running the real pipeline

### Step 1: Get agenda PDFs from your city website

Download PDF agendas from your city council or police board website. These are usually posted a week before each meeting.

Place them in:
```
data/<city>/records/<body-id>/agenda-YYYY-MM-DD.pdf
```

For example:
```
data/detroit/records/city-council/agenda-2026-11-18.pdf
data/detroit/records/bopc/agenda-2026-11-14.pdf
```

### Step 2: Get search log CSVs (via FOIA)

Submit a FOIA (Freedom of Information Act) request to your police department asking for the ALPR/Flock camera search logs as a CSV export. The department will mail or email a CSV file.

Place it in:
```
data/<city>/records/<body-id>/search-log-YYYY.csv
```

### Step 3: Fetch camera locations

```bash
make cameras CITY=detroit
```

This is the only step that uses the internet. It pulls camera pin locations from OpenStreetMap and DeFlock. Run it once, then again periodically to stay current.

### Step 4: Audit the records

```bash
make audit CITY=detroit
```

This runs the AI model on all PDFs and CSVs in `data/<city>/records/`. It extracts:
- Contract/expansion/renewal items from agendas
- Immigration-related, federal, out-of-state, and unjustified searches from logs

**Nothing is published yet.** Results go to `data/<city>/findings.json` for your review.

### Step 5: Review findings (required)

```bash
make review CITY=detroit
```

This shows you each finding the AI extracted, one at a time. For each one you can:
- **Approve** (a) — publish it
- **Reject** (r) — discard it
- **Edit** (e) — fix the summary or action type
- **Skip** (s) — decide later

Nothing publishes without your approval.

### Step 6: Publish

```bash
make publish CITY=detroit
```

Builds the public feed, shareable cards (PNG), and the vote alert Atom feed.

### Step 7: Preview and deploy

```bash
make serve
# open http://localhost:8000
```

If it looks right, push to GitHub — the CI will deploy to GitHub Pages automatically.

---

## Make targets reference

| Command | What it does |
|---------|-------------|
| `make demo` | Full pipeline on synthetic data (no network, no model needed) |
| `make cameras CITY=<id>` | Fetch real camera locations from OpenStreetMap |
| `make audit CITY=<id>` | Run the AI model on PDFs and CSVs in records/ |
| `make review CITY=<id>` | Approve/reject findings interactively |
| `make publish CITY=<id>` | Build the public feed, cards, and alerts |
| `make outcomes CITY=<id>` | Track vote results after a meeting |
| `make placement CITY=<id>` | Download Census data and analyze camera density |
| `make tips CITY=<id>` | Process anonymous community comments from the tip form |
| `make report` | Impact metrics across all cities |
| `make model` | Evaluate AI accuracy vs. your review decisions |
| `make check` | Run all tests including the privacy headless-browser check |
| `make check-config` | See which city config fields still need filling |
| `make clean-sample` | Remove synthetic demo data before deploying |
| `make new-city` | Interactive wizard to add a new city |
| `make serve` | Preview the site at http://localhost:8000 |

---

## Adding a new city

```bash
make new-city
```

The wizard asks for the city name, state, and languages, then creates:
- `cities/<city>.json` — the city config (edit this to add landmarks, phone numbers, etc.)
- `data/<city>/records/` — where you put agenda PDFs
- `data/<city>/tips/inbox/` — where community comments land

After that, the main things to fill in `cities/<city>.json`:
1. **bbox** — the bounding box for camera queries (use https://boundingbox.klokantech.com)
2. **landmarks** — real street names from OpenStreetMap
3. **call_script** — translate to all languages with native speaker review
4. **census** — FIPS state/county codes (https://www.census.gov/library/reference/code-lists/ansi.html)
5. **call_targets.phone** — verify real public office numbers before adding

---

## Keeping data private

All private data lives in `data/` and is excluded from git by `.gitignore`:

| What's private | Location |
|----------------|----------|
| Agenda PDFs | `data/*/records/` |
| Unreviewed AI output | `data/*/findings.json` |
| Raw OSM cache | `data/*/raw/` |
| Organizer notes | `data/*/pilot_log.csv` |
| Community tips | `data/*/tips/` |

The only file that gets deployed is `site/data/<city>/public_feed.json`, which contains only approved, human-reviewed findings.

---

## Troubleshooting

**`make demo` fails with import error**
Make sure you activated the virtualenv: `source .venv/bin/activate`

**Ollama not found**
Install from https://ollama.com and restart your terminal.

**`make audit` times out**
The AI model is running slowly. Try a smaller `num_ctx` in `cities/<city>.json` (e.g., 4096). Or verify Ollama is running: `curl http://localhost:11434/api/tags`

**`make check` fails at check_site.py**
Playwright needs a running site: run `make serve` in a second terminal first, then `make check`.

**CI blocks deploy with "SAMPLE data"**
Run `make clean-sample` to remove demo data, then push again.

---

## Getting help

Questions? Open an issue in the GitHub repo (see `site.json` → `repo_url`), or reach out via Signal (see `site.json` → `contact_signal_url`).
