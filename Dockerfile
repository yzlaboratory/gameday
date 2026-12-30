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
EXPOSE 4321 9464
# Env vars come from compose `environment:`. In production the preload imports
# the app's SSM parameters (including IG_ACCESS_TOKEN) into the environment;
# local dev can still supply IG_ACCESS_TOKEN via .env, which is excluded by
# .dockerignore so secrets never enter an image layer.
CMD ["node", "--experimental-loader=@opentelemetry/instrumentation/hook.mjs", "--import", "./dist-server/server/telemetry.js", "--import", "./dist-server/preload.js", "dist-server/server.js"]
