# Testing Checklist

## Build Smoke Test

Run:

```bash
docker compose up --build -d
docker compose ps
```

Open:

```text
http://localhost:8080
```

Confirm JSON endpoints:

```text
http://localhost:8080/blind-map-challenge/blind-map-paths-34.json
http://localhost:8080/blind-map-challenge/blind-map-paths-63.json
```

## 34 Province/City Mode

Check:

- Start screen defaults to `34 tinh/thanh moi`.
- Classic mode total is 34.
- Drag/drop for a merged unit works on any component path.
- `TP. Ho Chi Minh` is correct on `binhduong`, `hcm`, or `baria`.
- Correct placement colors all component paths of a merged unit.
- Wrong drops flash and shake all component paths of the dropped-on merged unit:
  - Drop incorrectly on `hanam`; all of `ninh-binh` flashes.
  - Drop incorrectly on `thaibinh`; all of `hung-yen` flashes.
  - Drop incorrectly on `haiduong`; all of `hai-phong` flashes.
- Hover and hint highlight all component paths of a merged unit.
- Internal borders inside merged units are not visually distracting, especially:
  - `ninh-binh`: `hanam`, `ninhbinh`, `namdinh`
  - `hung-yen`: `thaibinh`, `hungyen`
  - `hai-phong`: `haiduong`, `haiphong`
- Borders between different 34-mode units remain visible.

## 63 Province/City Mode

Check:

- Start screen can switch to `63 tinh/thanh cu`.
- Classic mode total is 63.
- Existing click, drag/drop, hint, hover, wrong, and correct behavior remains intact.
- Hanoi does not show the old false internal split line.

## Other Game Modes

Check both map versions for:

- Daily mode selects from the active dataset.
- Region mode filters from the active dataset.
- Result screen totals match the selected dataset.
- Best scores and history do not mix between `v2025-34` and `v63`.
