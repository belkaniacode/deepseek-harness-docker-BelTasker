FROM node:24-bookworm-slim@sha256:8e12e31d005d7c14673383bdc64449a483168ec397230792c493fce5c28013e8

USER root
RUN apt-get update && apt-get install -y --no-install-recommends \
    bash ca-certificates git python3 ripgrep procps \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/dsh
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund \
    && npm install --global pnpm@10.26.2 --no-audit --no-fund \
    && npm cache clean --force
RUN install -d -m 0700 -o 1000 -g 1000 /data /workspace /projects/melodia /projects/melodia/backend /projects/melodia/frontend
COPY docker/entrypoint.sh /usr/local/bin/dsh-container
COPY docker/enable-subscriptions.py /usr/local/lib/enable-subscriptions.py
COPY docker/launch-harness.mjs /usr/local/lib/launch-harness.mjs
RUN chmod 0555 /usr/local/bin/dsh-container
# Keep pnpm state writable and use the image-pinned executable, not auto-downloads.
ENV HOME=/data DSH_HOME=/data/.dsh NODE_ENV=production \
    XDG_CACHE_HOME=/data/.cache XDG_DATA_HOME=/data/.local/share \
    XDG_STATE_HOME=/data/.local/state \
    npm_config_manage_package_manager_versions=false
USER 1000:1000
WORKDIR /workspace
ENTRYPOINT ["/usr/local/bin/dsh-container"]
CMD ["web", "--port", "3080", "--no-open", "--public-url", "http://127.0.0.1:3080"]
