# Blind Map Challenge - Project Overview

## Purpose

This project is a Nuxt 3 browser game for learning Vietnam provinces on a blind map. Players choose a game mode, then identify provinces by dragging or clicking province names onto SVG map regions.

The app supports two map datasets:

- `v2025-34`: the current 34 province/city dataset, used as the default game mode.
- `v63`: the legacy 63 province/city dataset.

## Main Stack

- Nuxt 3 and Vue 3 with `<script setup lang="ts">`
- TypeScript
- Tailwind CSS
- Iconify icons through `@iconify/vue`
- Docker Compose for production-style local run

## Important Entry Points

- `pages/index.vue`: app route entry.
- `index.vue`: top-level game state shell.
- `components/StartScreen.vue`: game mode, difficulty, region, and map version selection.
- `components/GameScreen.vue`: main gameplay layout and popup handling.
- `components/VietnamMap.vue`: SVG map rendering, hover, click, drop, zoom, and map-version-aware highlighting.
- `components/ResultScreen.vue`: score and result summary.
- `composables/useGameLogic.ts`: core game rules and scoring.
- `composables/useLocalStorage.ts`: settings, history, daily results, and best score persistence.

## Data Files

- `data/provinces.ts`: legacy 63 province/city dataset.
- `data/provinces-34.ts`: current 34 province/city dataset.
- `data/province-datasets.ts`: dataset selector and helpers.
- `data/map-paths.ts`: generated SVG path source. Avoid manual edits unless the generation source is intentionally changing.
- `scripts/generate-map-data.mjs`: build-time generator for JSON map files served from `public/blind-map-challenge`.

## Public Build Artifacts

The generated JSON map files are build artifacts:

- `public/blind-map-challenge/blind-map-paths.json`
- `public/blind-map-challenge/blind-map-paths-63.json`
- `public/blind-map-challenge/blind-map-paths-34.json`

Do not hand-edit these files. Change source data or the generator script, then run the generator/build again.

