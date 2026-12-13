# Father-in-law

Personal birth-chart instance scaffolded from `apps/birth-chart/template`.

## Configure birth data

```bash
cp config/person.example.json config/person.json
# edit config/person.json — set isSample to false
```

`config/person.json` is gitignored. For private Cursor publish, bind secret `PERSON_CONFIG` to the same JSON.

## Run

```bash
npm install
npm run verify
npm run dev   # http://localhost:3460
```

## Publish

Publish **this folder** (`apps/birth-chart/instances/father-in-law`) as a Cursor private/team app after real birth data is in. Do not publish sample data unless asked.
