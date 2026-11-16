FROM python:3.11-slim

WORKDIR /app

# System deps for Pillow and playwright
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libffi-dev \
    libjpeg-dev \
    zlib1g-dev \
    libpng-dev \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install playwright browsers (needed for check_site.py privacy tests)
RUN playwright install chromium --with-deps

COPY . .

# Default: show help
CMD ["make", "help"]
