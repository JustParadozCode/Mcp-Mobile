FROM node:24-slim

# Bun is the canonical package manager for this repo (see "packageManager"
# in package.json + bun.lock). Copy in the exact pinned Bun release.
COPY --from=oven/bun:1.5.0-slim /usr/local/bin/bun /usr/local/bin/bun

WORKDIR /app

# Install dependencies from the frozen lockfile first (better layer caching).
# --ignore-scripts: skip the prepare/build hook here; we build explicitly below.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# Copy source (.dockerignore keeps host node_modules/ and dist/ out)
COPY . .

# Build dist/ (tsc + copy-assets)
RUN bun run build

# Environment defaults (set after install so devDependencies are present)
ENV NODE_ENV=production
ENV PORT=16384

# Expose the single port (bridge + MCP)
EXPOSE 16384

# Start in HTTP mode
CMD ["node", "dist/index.js", "--http"]
