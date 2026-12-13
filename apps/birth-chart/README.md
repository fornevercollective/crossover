# Private Birth Chart

Personal natal chart web app (SVG wheel, reading, forecast, health/vitality notes) built to be published as a **private / team** Cursor app — not a public site.

## Enter real birth data

1. Copy the example config:

```bash
cp config/birth.example.json config/birth.json
```

2. Edit `config/birth.json` with:

- `displayName`
- `date` (`YYYY-MM-DD`)
- `time` (`HH:MM` 24-hour local civil time)
- `timeZone` (IANA, e.g. `America/Los_Angeles`)
- `latitude` / `longitude` (decimal degrees; east/north positive)
- `placeLabel` (human-readable place)
- `houseSystem` (default `placidus`)
- set `isSample` to `false`

`config/birth.json` is **gitignored**. Do not commit real birth data to this public repo.

### For private Cursor publish

Set a Cursor app secret `BIRTH_CONFIG` to the same JSON (string), then bind it with `bind-app-secrets`. The server reads `process.env.BIRTH_CONFIG` first. Prefer secrets over committing.

## Develop

```bash
cd apps/birth-chart
npm install
npm run verify   # chart math vs known reference
npm run dev      # http://localhost:3456
```

## Sections

- **Chart** — wheel, planets/signs/houses, Asc/MC, aspects, element/modality balance
- **Reading** — written interpretations for placements, houses, major aspects
- **Forecast** — transit timeline (outers, returns, eclipse windows, stations, progressions)
- **Health Notes** — vitality lens (6/8/12, Saturn/Mars/Neptune, sign body-area metaphors) with disclaimer; no herbal advice

## Publish readiness

Do **not** publish until real birth data is configured (local `birth.json` or `BIRTH_CONFIG` secret) unless explicitly asked. Publish as **private** or **team** via Cursor `publish-app` — no custom login.
