# PublicEye Local — one command per step. Run `make help`.
# Pick a city with CITY=detroit (cities/*.json). Default: inkster.
PY ?= python3
CITY ?= inkster
CITIES := $(basename $(notdir $(wildcard cities/*.json)))

help:
	@echo "Cities: $(CITIES)   (use CITY=<id>, default $(CITY))"
	@echo ""
	@echo "make demo        Full pipeline on SYNTHETIC data for every city (no network, no model)"
	@echo "make cameras     Fetch real ALPR pins + landmarks from OpenStreetMap (needs internet)"
	@echo "make audit       Audit data/\$$CITY/records/ with your local model (offline)"
	@echo "make review      Approve/reject findings (nothing publishes without this)"
	@echo "make publish     Build feed, cards, handout, and vote alerts"
	@echo "make outcomes    Start tracking results for flagged votes"
	@echo "make placement   Camera density vs. immigrant share of residents (Census; downloads once)"
	@echo "make tips        Process comments in data/\$$CITY/tips/inbox (redact, theme, review, report)"
	@echo "make report      Impact metrics across all cities -> reports/metrics.md"
	@echo "make model       Model accuracy vs. volunteer reviews + training data -> reports/model_eval.md"
	@echo "make clean-sample  Remove all synthetic demo output (do this before deploying)"
	@echo "make check-config  Validate city configs for launch readiness (phones, glossaries, etc.)"
	@echo "make check       Tests + headless-browser privacy check of site/"
	@echo "make serve       Preview site at http://localhost:8000"

demo:
	@for c in $(CITIES); do \
	  echo "== $$c =="; \
	  $(PY) tests/make_fixtures.py --city $$c && \
	  $(PY) scripts/fetch_cameras.py --city $$c --raw-dir tests/fixtures/$$c/overpass --sample && \
	  $(PY) scripts/audit_records.py --city $$c --records tests/fixtures/$$c/records --backend mock --sample && \
	  $(PY) scripts/review.py --city $$c --approve-sample && \
	  $(PY) scripts/placement.py analyze --city $$c --census-dir tests/fixtures/$$c/census > /dev/null && \
	  $(PY) scripts/build_feed.py --city $$c && \
	  $(PY) scripts/generate_cards.py --city $$c || true && \
	  $(PY) scripts/alerts.py --city $$c > /dev/null || exit 1; \
	done
	@echo "→ make serve, then open http://localhost:8000"

cameras:
	$(PY) scripts/fetch_cameras.py --city $(CITY)

audit:
	$(PY) scripts/audit_records.py --city $(CITY)

review:
	$(PY) scripts/review.py --city $(CITY)

publish:
	$(PY) scripts/build_feed.py --city $(CITY)
	$(PY) scripts/generate_cards.py --city $(CITY)
	$(PY) scripts/alerts.py --city $(CITY)

outcomes:
	$(PY) scripts/outcomes.py --city $(CITY)

placement:
	$(PY) scripts/placement.py download --city $(CITY)
	$(PY) scripts/placement.py analyze --city $(CITY)

tips:
	$(PY) scripts/tips.py process --city $(CITY)
	$(PY) scripts/tips.py review --city $(CITY)
	$(PY) scripts/tips.py report --city $(CITY)

report:
	$(PY) scripts/outcomes.py --report

model:
	$(PY) scripts/model_report.py

clean-sample:
	@$(PY) -c "import json,glob,shutil,os; \
[ (shutil.rmtree(os.path.dirname(p)), shutil.rmtree('data/'+os.path.basename(os.path.dirname(p)), ignore_errors=True), print('removed sample', p)) \
  for p in glob.glob('site/data/*/public_feed.json') if json.load(open(p)).get('sample') ]"
	@rm -rf tests/fixtures training/*.jsonl reports
	@$(PY) -c "import sys; sys.path.insert(0,'scripts'); import build_feed; build_feed.refresh_city_index()"

new-city:
	$(PY) scripts/new_city.py

check-config:
	$(PY) scripts/check_config.py --warn-only

check:
	$(PY) tests/test_rules.py
	$(PY) tests/test_integration.py
	$(PY) tests/check_site.py

serve:
	cd site && $(PY) -m http.server 8000 --bind 127.0.0.1

.PHONY: placement tips help demo cameras audit review publish outcomes report model clean-sample check-config check serve new-city
