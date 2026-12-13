# Birth chart — template + instances

Reusable **private** natal chart app. The shared product lives in `template/`. Each person gets their own folder under `instances/` with a per-person config (branding, birth data, sections, theme, forecast horizon).

```
apps/birth-chart/
  template/                 # reusable Next.js app (no real person data)
  instances/<slug>/         # one deployable app per person
  scripts/scaffold-instance.mjs
```

## Create a new person’s instance

From `apps/birth-chart/`:

```bash
npm run scaffold -- <slug> --name "Display Name" --sample
# example:
npm run scaffold -- father-in-law --name "Father-in-law" --sample
```

Useful flags: `--accent "#d6ba78"`, `--greeting "..."`, `--forecast-days 400`, `--no-health`, `--force`.

This copies `template/` → `instances/<slug>/`, writes a customized `config/person.example.json`, and sets a unique dev port.

## Enter real birth data (private)

```bash
cd instances/<slug>
cp config/person.example.json config/person.json
# edit person.json — set isSample: false and real date/time/place/coords
```

`config/person.json` is **gitignored**. Never commit real birth data.

For Cursor private publish, set secret `PERSON_CONFIG` to that same JSON and bind it with `bind-app-secrets` — preferred over committing.

### Person config fields

| Field | Purpose |
| --- | --- |
| `displayName`, `eyebrow`, `greeting`, `appTitle` | Branding / copy |
| `date`, `time`, `timeZone`, `latitude`, `longitude`, `placeLabel`, `houseSystem` | Birth data |
| `theme.accent` / `accentHot` / `sea` | Theme colors |
| `sections.chart\|reading\|forecast\|health` | Which tabs show |
| `healthLens` | Vitality notes on/off (also hides Health tab when false) |
| `forecastDays` | Forecast scan window (default 400) |
| `isSample` | Shows Sample data badge when true |

## Develop

```bash
# Template (sample only)
cd template && npm install && npm run verify && npm run dev

# A person instance
cd instances/father-in-law && npm install && npm run verify && npm run dev
```

From the workspace root (`apps/birth-chart/`):

```bash
npm run verify                 # template ephemeris checks
npm run verify:father-in-law
npm run build:father-in-law
```

## Publish an instance

1. Put real birth data in `person.json` or `PERSON_CONFIG` (not in git).
2. Publish the **instance folder** (e.g. `apps/birth-chart/instances/father-in-law`) with Cursor `publish-app` as **private** or **team**.
3. Do **not** publish until real data is configured unless explicitly asked.

No custom login — Cursor private/team gate is the access control.

## Father-in-law instance

Scaffolded at `instances/father-in-law/` with **sample placeholder** data until real birth details arrive. Not published yet.
