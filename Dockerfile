# Multi-stage so devDeps (Vite, Vitest, TypeScript, types, …) never enter the
# runtime image.
FROM node:22 AS builder
WORKDIR /gameday-website
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN npm run build

FROM node:22 AS runtime
WORKDIR /gameday-website
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --legacy-peer-deps && npm cache clean --force
COPY --from=builder /gameday-website/dist ./dist
COPY --from=builder /gameday-website/dist-server ./dist-server
ENV HOST=0.0.0.0
ENV PORT=4321
ENV NODE_ENV=production
ENV NPM_CONFIG_LOGLEVEL=info
EXPOSE 4321
# Env vars come from compose `environment:`. In production the app reads the
# system user token from Secrets Manager via IG_TOKEN_SECRET_ID; IG_ACCESS_TOKEN
# remains a local-dev/bootstrap fallback. The local `.env` file is excluded by
# .dockerignore so the secret never enters an image layer.
CMD ["node", "dist-server/server.js"]
