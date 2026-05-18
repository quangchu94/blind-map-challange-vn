# Build And Docker

## Local Commands

Use these package scripts:

```bash
npm run dev
npm run build
npm run preview
npm run generate:map
```

`npm run build` runs `scripts/generate-map-data.mjs` before `nuxt build`.

## Docker Compose

Run the app with:

```bash
docker compose up --build -d
```

The app is served at:

```text
http://localhost:8080
```

Check the container with:

```bash
docker compose ps
```

## Generated JSON Checks

After a Docker build, these URLs should return HTTP 200:

```text
http://localhost:8080/blind-map-challenge/blind-map-paths-34.json
http://localhost:8080/blind-map-challenge/blind-map-paths-63.json
```

## Docker Files

- `Dockerfile`: builds and runs the Nuxt server.
- `docker-compose.yml`: exposes container port `3000` on host port `8080`.
- `.dockerignore`: keeps Docker context small.

## Build Artifacts

Do not commit or edit generated runtime folders unless the project intentionally starts tracking them:

- `.nuxt`
- `.output`
- `node_modules`

