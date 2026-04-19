# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Bot**: Telegraf (Telegram bot) — Wingo 1-Min Prediction Bot

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server + Telegram bot locally

## Project: Wingo Prediction Bot

A Telegram bot that predicts Wingo 1-minute game results using pattern analysis and 3-level Martingale money management.

### Features
- Predicts both **colour** (Red/Green/Violet) and **size** (Big/Small) for each round
- Shows win/loss for both colour and size when result is entered
- 3-level Martingale system (Level 1 → 2 → 3 on loss, reset on win)
- Manual result entry via number keyboard
- Auto-polling via platform API (BDGWin, etc.)
- Browser bookmarklet for auto result detection
- Firefox extension for auto result detection
- Termux bridge script for phone-based auto polling
- Stats, History, and Pattern Analysis commands

### DB Schema changes
- `predictions` table has `pred_size` column (text, nullable) — stores predicted size per prediction
- `wingo_results_cache` stores actual results with color and size
