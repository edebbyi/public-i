# PublicEye Local

**An offline AI early-warning system for license plate surveillance.** PublicEye reads city council and police-board agendas and ALPR search logs on a volunteer's own laptop. It flags every plate-reader contract, renewal, expansion, or data-sharing deal *before the vote*. It turns those findings into multilingual alerts, shareable cards, and a zero-tracking mobile page so organizers can fill the room.

Built for immigrant workers and mixed-status families. That's why no tracking, no accounts, and no names is the core of the design, not a feature.

| City | Bodies watched | Languages |
|---|---|---|
| Inkster, MI | City Council | English, Spanish, Arabic |
| Detroit, MI | City Council, Board of Police Commissioners | English, Spanish, Arabic |
| Miami-Dade, FL | County Commission, City of Miami, Miami Beach, Doral, Coral Gables | English, Spanish, Haitian Creole |

Each city is one file in `cities/`. Copying a file is all it takes to add another.

## Pages

| Page | Who it's for | What's on it |
|---|---|---|
| `index.html` (landing) | Anyone with the link or QR code | What PublicEye is, one card per city (headline finding and next vote), what you can do, privacy promises, how it works, how to bring it to your city |
| `city.html#<city>/<lang>` | Residents | Vote alerts, who searched the cameras (with breakdowns), placement comparison, neighbors' voices, places you go, what we're watching, call script, share cards |
| `tip.html#<city>/<lang>` | Residents | Share your thoughts anonymously |

Site-wide settings (partners shown in the footer, repo link, team contact) live in `site.json`. Old links to `index.html#<city>/<lang>` redirect to the city page.

## What it does

1. **Early warning:** flags surveillance items on upcoming agendas and builds vote-alert cards plus copy-paste Signal/WhatsApp messages in every chapter language. It also publishes a subscribable `alerts.xml` feed that needs no account.
2. **Log audits:** counts immigration-related, federal, and out-of-state searches of local cameras. It also counts searches with **no case number or only a vague reason** ("inv"). Flock has said case codes will be mandatory for searches by year-end, so a log full of blanks is now evidence of a broken safeguard.
3. **Camera map context:** for each neighborhood landmark (Calle Ocho, Little Haiti's NE 2nd Ave, W. Vernor in Southwest Detroit…), it shows how many crowdsourced camera pins sit nearby.
4. **Policy watch:** a hand-verified "What we're watching" list, for example the Florida state-road ban and Miami Beach's push to keep cameras.
5. **Impact metrics:** tracks what happened at each flagged vote (turnout, public comments, result) and rolls it up for grant reports.

## Who is searching, and where the cameras are

- **Lead with the search findings.** The page and the summary card open with the strongest fact: how many searches of local cameras mentioned immigration enforcement, over what period, and by which agencies. The camera count comes second.
- **Breakdowns:** each search finding expands to show counts by agency and by month, the words in the stated reasons, and how many camera networks a typical search reached. Plates, officer names, case numbers, and exact times are never shown.
- **Where hits land:** audit logs usually record *who* searched, not *which camera* returned a hit. If your FOIA request gets hit-location data (latitude/longitude or camera names), `audit_records.py` groups it by corridor. Any group with fewer than 5 hits is pooled into "other locations," so no one person's movements can be traced.
- **Placement comparison (`make placement CITY=<city>`):** compares cameras per 10 km of major road across Census tracts grouped by the share of residents born abroad (ACS table B05002). It downloads public data once, then runs offline. It writes `reports/<city>_placement.md`, a shareable chart, and a section on the page. It shows *placement*, not intent. It never maps where immigrants live or gather: only totals by group are published.

## Anonymous comments ("Share your thoughts")

`site/tip.html` lets residents write why Flock worries them, or what they think of it, in any language. There is **no submission server**: anything that collects comments online sees each sender's connection, and that's the wrong trade for immigrant families. Instead:

- **On the phone:** prompts help people start, and a privacy check running on the phone warns if the text looks like it includes a phone number, email, street address, plate, or immigration status. Nothing is saved.
- **The person chooses how to share:** copy it to read at public comment or hand to an organizer, or send it to the chapter's Signal, WhatsApp, or email (set in `tips` in the city file; empty ones are hidden). The page tells them plainly that a message or email shows their number or address to whoever receives it.
- **On the organizer's laptop:** paste comments into `data/<city>/tips/inbox/`, then run `make tips CITY=<city>`. Rules strip contact details and plates first. The local model removes names, workplaces, family details, and immigration status, then tags themes and translates to English. The rules run again on the model's output. Only redacted text is kept (`--purge` deletes the originals).
- **A person approves every comment** and separately decides whether its quote may appear publicly. `reports/<city>_community_voices.md` gives council-ready counts and quotes. The public page shows theme counts and only the quotes marked publishable.

## The community-trained model

PublicEye runs a small open model (Qwen2.5, 3B parameters) on a volunteer's own laptop. No cloud, no frontier-model API. Every volunteer decision in `review.py` (approve, reject, fix a translation) becomes a labeled example. That turns the review gate into a training loop the community owns:

- **`make model`** scores the local model against those decisions and writes `reports/model_eval.md`. The report covers precision on agenda items, how many quotes matched the source exactly, and the share of translations accepted without edits, per language.
- It also exports `training/train.jsonl` and `training/valid.jsonl`: public agenda excerpts plus reviewed translations, never search logs. You can fine-tune a smaller specialized model on them (see `training/README.md`), then compare it head-to-head with `--eval-model`.
- **Glossaries:** native speakers in each chapter add approved wording to `glossary` in the city file, and every translation must use it.

## Counting users without tracking them

The site never counts visitors. Usage is logged by people, not by the page. After each workshop, chat drop, or meeting, an organizer adds one row to `data/<city>/pilot_log.csv`: date, chapter, setting, people reached, people who tried it, languages, and feedback (no names). `make report` totals these alongside alerts, turnout, and vote results.

## Privacy guarantees, and how each is enforced

| Promise | Enforcement |
|---|---|
| No cloud AI | `scripts/llm.py` refuses any model endpoint that resolves to a public IP. |
| No tracking of residents | A Content-Security-Policy in the page makes the browser block every request to another site. No cookies, no storage, no forms, no analytics. `tests/check_site.py` loads every city in every language in headless Chrome and fails on a single third-party request, cookie, or storage write. |
| No addresses | Residents tap preset public places. |
| No plates, officer names, or case numbers published | The auditor reads only agency, reason, and time. For case numbers it checks only *whether the field is blank*, never the value. Tests assert that no plate or case number appears in any output. Raw records are git-ignored. |
| No AI claim without a human | Every agenda finding carries a verbatim quote checked against the source. `review.py` approval is required before anything is published. |
| No unverified policy claims | Watch items publish only after an organizer sets `verified: true`. |
| No sample data in production | Sample data shows red banners, and the deploy workflow refuses to publish it. |
| No accounts for alerts | Alerts are copy-paste text, images, and an Atom feed. There's no push server and no subscriber list. |

## Quickstart

```bash
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
make demo && make serve        # all three cities on synthetic data → http://localhost:8000
```

### Real run (per city)

```bash
ollama pull qwen2.5:3b-instruct            # one time

make cameras  CITY=detroit                 # only step that uses the internet
# put agenda PDFs and audit CSVs in data/detroit/records/<body id>/
#   e.g. data/detroit/records/bopc/2026-11-20_agenda.pdf
make audit    CITY=detroit                 # offline
make review   CITY=detroit                 # approve / reject / fix translations
make publish  CITY=detroit                 # feed + cards + handout + vote alerts
make outcomes CITY=detroit                 # start tracking flagged votes
make check                                 # tests + privacy check (needs: playwright install chromium)
```

After each meeting, fill in `turnout`, `public_comments`, and `result` in `data/<city>/outcomes.csv`. Then run `make report` to write `reports/metrics.md`: items flagged before the vote, alerts sent, people turned out, items stopped, delayed, or amended, plus log-audit totals.

### Weekly rhythm for organizers

1. Download the new agenda packets for each body into `data/<city>/records/<body>/`.
2. `make audit review publish CITY=<city>`. Vote alerts print to the terminal; paste them into the chapter chat with the alert card.
3. `python scripts/alerts.py --city <city> --mark-sent` logs that the alert went out.
4. After the meeting, update `outcomes.csv`.
5. Re-check each watch item in `cities/<city>.json` and update `checked`.

## Launch this week

1. On your laptop: `pip install -r requirements.txt`, install Ollama, then `ollama pull qwen2.5:3b-instruct`.
2. `make clean-sample`.
3. For each city you launch: `make cameras CITY=<id>`. Add at least one real agenda packet (and the Flock transparency-portal numbers if you have them), then run `make audit review publish outcomes CITY=<id>`.
4. Create the GitHub repo, push, and turn on Pages (Settings → Pages → Source: GitHub Actions). Put the live URL in `site_url` in each city file and run `make publish` again so the cards get QR codes.
5. Share the link and cards with the chapters, and log every session in `pilot_log.csv`.
6. Run `make report model` and use those numbers in the proposal.

## Before going live: checklist

- [ ] **Landmarks:** run `make cameras` and confirm each landmark resolved. If one misses, add a `fallback` in the city file.
- [ ] **Phone numbers:** fill in `call_targets` with verified public office numbers. The dial buttons stay hidden until you do.
- [ ] **Watch items:** confirm each item's current status, then set `verified: true`. The Florida items are as reported in Sept 2026, so check whether the suspensions still hold.
- [ ] **Partners:** add group names to `partners` only after each group agrees to be named publicly.
- [ ] **Translations:** have native speakers review them, especially Arabic and Haitian Creole. 3B models are weak in both. On a 16 GB laptop, `qwen2.5:7b-instruct` is better and still within the ≤8B limit.
- [ ] **Florida camera pins:** state-road cameras were ordered removed by Sept 30, 2026. OpenStreetMap pins may lag, so spot-check and update DeFlock before quoting counts.
- [ ] **Detroit framing:** DPD *policy* bars using plate data for immigration enforcement. As of the last check, council members were seeking assurances and a usage report; no separate ordinance had passed. Logs showing immigration-coded searches are evidence against that policy.

## Getting records

- **Agendas:** each body's agenda portal. Use the full packet, not the summary.
- **Flock transparency portals:** aggregate stats and sharing partners.
- **Network audit / search logs:** request through FOIA (Michigan: MCL 15.231; Florida: Ch. 119). Ask for the *search audit log* with agency, reason, case number, and time. These are separate from the plate images, which Flock now deletes after 7 days by default. Ask how long the agency keeps audit logs, and request them promptly. These files contain plates, so keep them in `data/<city>/records/`, which is git-ignored.

## Layout

```
cities/<city>.json      bbox, bodies, languages, landmarks, call script, watch items, partners
scripts/
  fetch_cameras.py      OSM/DeFlock pins + landmark geometry + counts
  audit_records.py      agendas (local LLM + quote check) and logs (rules + case-code checks)
  review.py             human approval gate
  build_feed.py         approved findings + verified watch items → site/data/<city>/public_feed.json
  generate_cards.py     summary, finding, and vote-alert cards + print handout
  alerts.py             copy-paste alert messages + alerts.xml
  outcomes.py           per-vote outcomes tracking + impact report
site/                   landing page (index.html), city dashboard (city.html), tip page (tip.html), app.js, style.css, data/<city>/…
tests/                  fixture generator, rule tests, headless privacy check
```

## Design choices

- **Rules, not AI, for anything counted.** Published numbers about ICE searches must be exact and reproducible.
- **Human review gate.** One wrong "ICE searched your data" claim could cost a chapter its credibility.
- **No Tailwind or CDN.** A CDN would be a third-party request, so the page uses hand-written CSS.
- **Copy-paste alerts, no push service.** Push needs subscriber lists, which would mean a database of people. Chapter chats already exist.

## License

MIT. Camera data © OpenStreetMap contributors (ODbL). Switch to AGPL-3.0 if you want hosted forks to stay open.
