# bun-server-template

A TypeScript API server template built with **Bun**, **Fastify 5**, **TypeBox**, **Drizzle ORM**, and **PostgreSQL**.

## Features

- **Fastify 5 + Autoload**: File-system-based route registration under `src/routes/`.
- **TypeBox**: Schema validation and static TypeScript types for routes and environment variables.
- **OpenAPI / Swagger UI**: Interactive API docs served at `/docs` (JSON spec at `/docs/json`).
- **Drizzle ORM + PostgreSQL**: Schema, relations, and `drizzle-kit` migration scripts.
- **Cookie-based Auth**: Email/password registration and login with Argon2 hashing, signed `httpOnly` session and refresh cookies, and `verifySession` decorator (supporting both cookies and `Authorization: Bearer` tokens).

## Prerequisites

- [Bun](https://bun.sh/) (v1.3+)
- [Docker](https://www.docker.com/) (for local PostgreSQL) or a running PostgreSQL instance

## Setup

1. **Install dependencies**:

   ```bash
   bun install
   ```

2. **Configure environment variables**:

   ```bash
   cp .env.example .env
   ```

   Update `POSTGRES_PASSWORD`, `COOKIE_SECRET`, and any other values in `.env`.

3. **Start PostgreSQL**:

   ```bash
   docker compose up -d
   ```

4. **Generate and run database migrations**:

   ```bash
   bun run db:generate
   bun run db:migrate
   ```

5. **Start the development server**:
   ```bash
   bun start
   ```
   The server listens at `http://<HOST>:<PORT>` (default `http://127.0.0.1:55555`) with Swagger UI at `/docs`.

## Scripts

| Script                | Description                                 |
| :-------------------- | :------------------------------------------ |
| `bun start`           | Run the server with `--watch` and `--check` |
| `bun test`            | Run the test suite                          |
| `bun check`           | Type-check all TypeScript files             |
| `bun run lint`        | Run ESLint                                  |
| `bun run lint:fix`    | Run ESLint with auto-fix                    |
| `bun run db:generate` | Generate Drizzle SQL migrations             |
| `bun run db:migrate`  | Apply Drizzle migrations                    |
| `bun run db:studio`   | Open Drizzle Studio                         |
