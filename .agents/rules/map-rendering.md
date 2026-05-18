# Map Rendering Rules

## Renderer

`components/VietnamMap.vue` owns SVG rendering and interaction.

It renders the map in two visual layers:

- Fill layer: interactive province paths from `mapPaths`.
- Border layer: visual province borders from `borderPaths`, with `pointer-events: none`.

This separation allows merged provinces in the 34-unit dataset to share fill/highlight behavior while drawing fewer internal borders.

## Generated Map Data

`VietnamMap.vue` fetches generated JSON by map version:

- `v2025-34` loads `/blind-map-challenge/blind-map-paths-34.json`
- `v63` loads `/blind-map-challenge/blind-map-paths-63.json`

The JSON shape is:

```ts
{
  mapPaths: Array<{ id: string; d: string; cx: number; cy: number }>
  borderPaths: Array<{ id: string; d: string }>
  vietnamOutline: string
}
```

## State Mapping

Never assume an SVG path id is the same as a gameplay province id in 34 mode.

Use `buildSvgPathProvinceMap()` to resolve:

- SVG path id to active province/city.
- Hover state across all paths in a merged province/city.
- Hint, wrong, and correct state across all paths in a merged province/city.

## Hanoi Border Fix

The map has a known issue where Hanoi may appear split by an internal border because its SVG data includes multiple subpaths. The current renderer avoids drawing the Hanoi border path directly through `shouldRenderBorder(svgPathId)`.

Preserve this behavior unless replacing it with a more accurate border override.

## 34-Mode Internal Borders

`scripts/generate-map-data.mjs` generates `borderPaths34` by removing shared edges between old province paths that belong to the same 34-unit province/city.

The generator should use tolerance-based matching instead of exact endpoint matching:

- Split long line segments before comparing them.
- Flatten curve commands into short line segments for border generation.
- Compare segment midpoint distance, parallel direction, and projected overlap.
- Remove only segments shared by two old paths in the same 34-mode province/city.

This is a render-layer fix. The original `mapPaths` remain unchanged for fill, click, drop, and hover.

If internal borders still appear for a specific merged province/city, prefer one of these approaches:

- Improve the border-generation script.
- Add a small targeted border override.
- Avoid manual edits to `data/map-paths.ts` and generated public JSON.
