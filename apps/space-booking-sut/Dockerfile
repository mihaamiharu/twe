FROM oven/bun:1.2-alpine AS base
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY tsconfig.json vite.config.ts ./
COPY src ./src

RUN bun run build:client

ENV NODE_ENV=production
ENV PORT=4000
ENV DATABASE_PATH=/app/data/sut.sqlite

EXPOSE 4000

CMD ["bun", "src/server/index.ts"]
