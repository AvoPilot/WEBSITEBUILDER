# Fourfold: API + built front end + headless Chromium for reading reference sites.
FROM node:22-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY package.json package-lock.json ./
# Dev dependencies are needed to build the front end; pruned after the build.
RUN npm ci --include=dev \
 && npx playwright install --with-deps chromium \
 && rm -rf /var/lib/apt/lists/*

COPY . .
RUN npm run build && npm prune --omit=dev

EXPOSE 8787
CMD ["node", "server/index.js"]
