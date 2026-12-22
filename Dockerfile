# Multi-stage so devDeps (Vite, Vitest, TypeScript, types, …) never enter the
# runtime image.
FROM node:22 AS builder
WORKDIR /clubsoft-website
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps
COPY . .
RUN npm run build

FROM node:22 AS runtime
WORKDIR /clubsoft-website
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --legacy-peer-deps && npm cache clean --force
COPY --from=builder /clubsoft-website/dist ./dist
COPY --from=builder /clubsoft-website/dist-server ./dist-server
ENV HOST=0.0.0.0
ENV PORT=4321
ENV NODE_ENV=production
ENV NPM_CONFIG_LOGLEVEL=info
EXPOSE 4321
# Env vars come from compose `environment:` (the deploy workflow injects
# IG_ACCESS_TOKEN from GitHub Actions). The local `.env` file is excluded by
# .dockerignore so the secret never enters an image layer.
CMD ["node", "dist-server/server.js"]
