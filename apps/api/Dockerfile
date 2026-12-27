# Build context is the repo root (so this can see the pnpm workspace
# and packages/shared), e.g.: docker build -f apps/api/Dockerfile .

FROM node:20

WORKDIR /usr/src/app

RUN corepack enable

# Copy just the workspace manifests first so dependency install is cached
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY packages/shared/package.json packages/shared/package.json

RUN pnpm install --frozen-lockfile

# Bundle the rest of the source
COPY apps/api apps/api
COPY packages/shared packages/shared

# Copy the production .env
COPY apps/api/.env apps/api/.env

RUN pnpm --filter @farm/api build

EXPOSE 8080

CMD ["pnpm", "--filter", "@farm/api", "start:prod"]
