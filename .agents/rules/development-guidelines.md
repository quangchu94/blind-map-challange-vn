# Development Guidelines

## General Style

- Follow the existing Nuxt 3 and Vue 3 `<script setup lang="ts">` style.
- Keep TypeScript types in `types/index.ts` when shared across components/composables.
- Prefer composables for reusable gameplay, timer, zoom, and storage behavior.
- Keep UI copy in Vietnamese unless there is a clear product reason to change it.

## Data Changes

- Treat `data/map-paths.ts` as generated SVG path data.
- Update `data/provinces.ts` only for legacy 63-mode province metadata.
- Update `data/provinces-34.ts` only for current 34-mode province/city metadata and merge mapping.
- If a change affects map output, run `npm run generate:map` or `npm run build`.

## Gameplay Changes

All gameplay logic must respect `mapVersion`.

For state that is rendered across the map, store the active province id when the state should affect a full merged 34-mode unit. Do not store only the raw SVG path id for wrong, hint, correct, or similar state unless the effect is intentionally limited to that one old path.

When adding or changing logic, check:

- Classic mode total count.
- Daily mode random selection.
- Region mode filtering.
- Drag/drop correctness.
- Click correctness.
- Hint state.
- Wrong state.
- Correct placement state.
- Best score and history storage keys.

## UI Changes

- The start screen must keep the 34/63 segmented toggle.
- Default new games to `DEFAULT_MAP_VERSION`.
- Avoid hard-coding `63` or `34` in results/gameplay when the value can come from the selected dataset.
- Use icons from `@iconify/vue` where buttons need symbols.

## Encoding Note

Some older files currently contain mojibake Vietnamese strings, especially the `Zone` literal for North. Be careful when changing zone values because TypeScript unions and existing dataset values must match.

If normalizing text encoding, do it as a dedicated change and update all affected type literals, data files, filters, colors, and tests/checks together.
