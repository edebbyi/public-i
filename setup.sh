#!/usr/bin/env bash
# PublicEye first-time setup. Run: bash setup.sh
# Sets up Python virtualenv, installs deps, pulls the AI model, and runs a demo.
set -e

VENV=".venv"
MODEL="qwen2.5:3b-instruct"
CITY="${PUBLICEYE_CITY:-inkster}"

echo "=== PublicEye Setup ==="
echo ""

# 1. Check Python version
PY=$(command -v python3 || command -v python || true)
if [ -z "$PY" ]; then
  echo "ERROR: Python 3.10+ is required. Install from https://python.org and re-run."
  exit 1
fi
PY_VER=$("$PY" -c "import sys; print(f'{sys.version_info.major}.{sys.version_info.minor}')")
PY_MAJOR=$(echo "$PY_VER" | cut -d. -f1)
PY_MINOR=$(echo "$PY_VER" | cut -d. -f2)
if [ "$PY_MAJOR" -lt 3 ] || { [ "$PY_MAJOR" -eq 3 ] && [ "$PY_MINOR" -lt 10 ]; }; then
  echo "ERROR: Python 3.10+ required (found $PY_VER). Please upgrade."
  exit 1
fi
echo "✓ Python $PY_VER"

# 2. Create virtualenv
if [ ! -d "$VENV" ]; then
  echo "Creating virtualenv in $VENV ..."
  "$PY" -m venv "$VENV"
fi
source "$VENV/bin/activate"
echo "✓ Virtualenv active"

# 3. Install Python dependencies
echo "Installing Python dependencies ..."
pip install --quiet --upgrade pip
pip install --quiet -r requirements.txt
echo "✓ Dependencies installed"

# 4. Install Playwright browsers (for privacy tests)
echo "Installing Playwright browsers ..."
playwright install chromium --with-deps 2>/dev/null || playwright install chromium
echo "✓ Playwright ready"

# 5. Check / install Ollama
if ! command -v ollama &>/dev/null; then
  echo ""
  echo "Ollama not found. Installing ..."
  if [[ "$OSTYPE" == "darwin"* ]]; then
    if command -v brew &>/dev/null; then
      brew install ollama
    else
      echo "  → Download Ollama from https://ollama.com and install it, then re-run setup.sh"
      exit 1
    fi
  elif [[ "$OSTYPE" == "linux"* ]]; then
    curl -fsSL https://ollama.com/install.sh | sh
  else
    echo "  → Download Ollama from https://ollama.com and install it, then re-run setup.sh"
    exit 1
  fi
fi
echo "✓ Ollama found"

# 6. Start Ollama if not already running
if ! curl -sf http://localhost:11434/api/tags >/dev/null 2>&1; then
  echo "Starting Ollama in background ..."
  ollama serve &>/dev/null &
  OLLAMA_PID=$!
  echo "  Waiting for Ollama to start ..."
  for i in $(seq 1 15); do
    sleep 2
    if curl -sf http://localhost:11434/api/tags >/dev/null 2>&1; then
      break
    fi
    if [ "$i" -eq 15 ]; then
      echo "ERROR: Ollama did not start. Try running 'ollama serve' manually."
      exit 1
    fi
  done
fi
echo "✓ Ollama running"

# 7. Pull model
echo "Pulling $MODEL (this may take a few minutes on first run) ..."
ollama pull "$MODEL"
echo "✓ Model ready"

# 8. Run demo pipeline (synthetic data, no network, no model)
echo ""
echo "Running demo pipeline on synthetic data ..."
make demo
echo "✓ Demo pipeline complete"

# 9. Run config check
echo ""
echo "Checking city configs ..."
python3 scripts/check_config.py --warn-only

echo ""
echo "=== Setup complete! ==="
echo ""
echo "Next steps:"
echo "  make serve                    # Preview the site at http://localhost:8000"
echo "  make check                    # Run all tests"
echo "  make check-config             # See what still needs filling in city configs"
echo "  make audit CITY=inkster       # Audit real records (place PDFs in data/inkster/records/ first)"
echo ""
echo "To add a new city:"
echo "  make new-city                 # Interactive city setup wizard"
echo ""
echo "Full docs: SETUP.md"
