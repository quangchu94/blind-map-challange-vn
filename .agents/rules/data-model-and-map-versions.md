# Data Model And Map Versions

## Core Types

Types live in `types/index.ts`.

Key type contracts:

- `MapVersion = 'v2025-34' | 'v63'`
- `GameConfig.mapVersion` is required.
- `GameResult.mapVersion` is required for new saved results.
- `Province.svgPathId` is the representative SVG path id.
- `Province.svgPathIds` is optional and contains all legacy SVG path ids that compose a merged province/city in the 34-unit dataset.

For compatibility, always use `getProvinceSvgPathIds(province)` from `data/province-datasets.ts` instead of reading `svgPathIds` directly.

## Dataset Selection

Use helpers from `data/province-datasets.ts`:

- `DEFAULT_MAP_VERSION`
- `getProvinceDataset(mapVersion)`
- `getProvinceSvgPathIds(province)`
- `buildSvgPathProvinceMap(dataset)`
- `findProvinceBySvgPathId(dataset, svgPathId)`

Avoid importing `provinces` or `provinces34` directly in gameplay components unless the file is specifically about data maintenance.

## 63 Province Mode

In `v63`, each province normally maps to exactly one SVG path id through `Province.svgPathId`.

Expected behavior:

- Total units: 63.
- Click, hover, hint, wrong, and correct states apply to one province path.
- Hanoi still keeps the render-layer workaround that removes the false internal border line.

## 34 Province/City Mode

In `v2025-34`, a province/city may map to multiple old SVG paths.

Examples:

- `tuyen-quang`: `hagiang`, `tuyenquang`
- `phu-tho`: `hoabinh`, `vinhphuc`, `phutho`
- `ho-chi-minh`: `binhduong`, `hcm`, `baria`
- `dong-nai`: `binhphuoc`, `dongnai`

Expected behavior:

- Total units: 34.
- Dropping a province/city onto any of its component path ids is correct.
- Correct, wrong, hint, and hover states should apply to the full merged unit.
- Gameplay state that must highlight a whole merged unit should store the active province id, not only the old SVG path id. For example, a wrong drop on `hanam` should set wrong state to `ninh-binh` so `hanam`, `ninhbinh`, and `namdinh` all flash together.
- Labels/dots should appear only once, using the representative `svgPathId`.
- Game history, daily results, and best scores must be scoped by `mapVersion`.

## Local Storage Compatibility

Old saved results may not contain `mapVersion`. Treat those as `v63` so legacy history remains readable.
