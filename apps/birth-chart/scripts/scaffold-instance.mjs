#!/usr/bin/env node
/**
 * Create a new personal birth-chart instance from the template.
 *
 * Usage:
 *   node scripts/scaffold-instance.mjs <slug> [options]
 *
 * Examples:
 *   node scripts/scaffold-instance.mjs father-in-law --name "Dad" --sample
 *   npm run scaffold -- alice --name "Alice" --accent "#c4a35a"
 *
 * Options:
 *   --name <displayName>     Display name (default: derived from slug)
 *   --eyebrow <text>         Header eyebrow
 *   --greeting <text>        Optional greeting line
 *   --accent <hex>           Theme accent
 *   --accent-hot <hex>       Bright accent
 *   --sea <hex>              Secondary accent
 *   --forecast-days <n>      Forecast horizon in days (default 400)
 *   --no-health              Disable health lens / Health Notes tab
 *   --sample                 Mark config as sample placeholder (default true for new instances)
 *   --force                  Overwrite existing instance directory
 *   --port <n>               Dev server port written into package.json (default auto)
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const TEMPLATE = path.join(ROOT, "template");
const INSTANCES = path.join(ROOT, "instances");

function usage(code = 1) {
  console.error(`Usage: node scripts/scaffold-instance.mjs <slug> [--name "..."] [--sample] [--force]`);
  process.exit(code);
}

function parseArgs(argv) {
  const out = {
    slug: null,
    name: null,
    eyebrow: "Private natal almanac",
    greeting: "Placeholder sample — replace with real birth data before publishing.",
    accent: "#d6ba78",
    accentHot: "#f0d7a0",
    sea: "#3d8f9c",
    forecastDays: 400,
    healthLens: true,
    sample: true,
    force: false,
    port: null,
  };
  const args = [...argv];
  if (!args.length || args[0] === "-h" || args[0] === "--help") usage(args[0] ? 0 : 1);
  out.slug = args.shift();
  while (args.length) {
    const a = args.shift();
    if (a === "--force") out.force = true;
    else if (a === "--sample") out.sample = true;
    else if (a === "--no-sample") out.sample = false;
    else if (a === "--no-health") out.healthLens = false;
    else if (a === "--name") out.name = args.shift();
    else if (a === "--eyebrow") out.eyebrow = args.shift();
    else if (a === "--greeting") out.greeting = args.shift();
    else if (a === "--accent") out.accent = args.shift();
    else if (a === "--accent-hot") out.accentHot = args.shift();
    else if (a === "--sea") out.sea = args.shift();
    else if (a === "--forecast-days") out.forecastDays = Number(args.shift());
    else if (a === "--port") out.port = Number(args.shift());
    else {
      console.error(`Unknown option: ${a}`);
      usage();
    }
  }
  return out;
}

function slugify(s) {
  return String(s)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function titleFromSlug(slug) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function nextPort() {
  const used = new Set([3456]);
  if (existsSync(INSTANCES)) {
    for (const dir of readdirSync(INSTANCES)) {
      const pkgPath = path.join(INSTANCES, dir, "package.json");
      if (!existsSync(pkgPath)) continue;
      try {
        const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
        const m = String(pkg.scripts?.dev ?? "").match(/-p\s+(\d+)/);
        if (m) used.add(Number(m[1]));
      } catch {
        // ignore
      }
    }
  }
  let p = 3460;
  while (used.has(p)) p += 1;
  return p;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const slug = slugify(opts.slug);
  if (!slug) usage();
  if (!existsSync(TEMPLATE)) {
    console.error(`Template missing at ${TEMPLATE}`);
    process.exit(1);
  }

  const dest = path.join(INSTANCES, slug);
  if (existsSync(dest)) {
    if (!opts.force) {
      console.error(`Instance already exists: ${dest}\nPass --force to overwrite.`);
      process.exit(1);
    }
    rmSync(dest, { recursive: true, force: true });
  }

  mkdirSync(INSTANCES, { recursive: true });
  cpSync(TEMPLATE, dest, {
    recursive: true,
    filter: (src) => {
      const base = path.basename(src);
      if (base === "node_modules" || base === ".next" || base === "out") return false;
      if (base === "person.json" || base === "birth.json") return false;
      return true;
    },
  });

  const displayName = opts.name?.trim() || `${titleFromSlug(slug)} (replace me)`;
  const port = opts.port && Number.isFinite(opts.port) ? opts.port : nextPort();

  const personExample = {
    _comment:
      "SAMPLE PLACEHOLDER — copy to person.json (gitignored) with real birth details, or set PERSON_CONFIG for private publish. Never commit real birth data.",
    isSample: opts.sample,
    instanceId: slug,
    displayName,
    eyebrow: opts.eyebrow,
    greeting: opts.greeting,
    appTitle: `${displayName.replace(/\s*\(replace me\)\s*/i, "").trim() || titleFromSlug(slug)} · Birth Chart`,
    date: "1961-07-01",
    time: "19:45",
    timeZone: "Europe/London",
    latitude: 52.8299,
    longitude: 0.513,
    placeLabel: "Sample place — replace with birth city",
    houseSystem: "placidus",
    theme: {
      accent: opts.accent,
      accentHot: opts.accentHot,
      sea: opts.sea,
    },
    sections: {
      chart: true,
      reading: true,
      forecast: true,
      health: opts.healthLens,
    },
    healthLens: opts.healthLens,
    forecastDays: Number.isFinite(opts.forecastDays) ? opts.forecastDays : 400,
  };

  writeFileSync(path.join(dest, "config", "person.example.json"), JSON.stringify(personExample, null, 2) + "\n");

  const pkgPath = path.join(dest, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  pkg.name = `birth-chart-${slug}`;
  pkg.description = `Private birth chart instance: ${slug}`;
  pkg.scripts = {
    ...pkg.scripts,
    dev: `next dev -p ${port}`,
    start: `next start -p ${port}`,
  };
  writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");

  const instanceReadme = `# ${displayName}

Personal birth-chart instance scaffolded from \`apps/birth-chart/template\`.

## Configure birth data

\`\`\`bash
cp config/person.example.json config/person.json
# edit config/person.json — set isSample to false
\`\`\`

\`config/person.json\` is gitignored. For private Cursor publish, bind secret \`PERSON_CONFIG\` to the same JSON.

## Run

\`\`\`bash
npm install
npm run verify
npm run dev   # http://localhost:${port}
\`\`\`

## Publish

Publish **this folder** (\`apps/birth-chart/instances/${slug}\`) as a Cursor private/team app after real birth data is in. Do not publish sample data unless asked.
`;
  writeFileSync(path.join(dest, "README.md"), instanceReadme);

  console.log(`Created instance: ${path.relative(process.cwd(), dest)}`);
  console.log(`  displayName: ${displayName}`);
  console.log(`  port: ${port}`);
  console.log(`  next: cd ${path.relative(process.cwd(), dest)} && npm install && npm run dev`);
  console.log(`  then: cp config/person.example.json config/person.json  # add real birth data`);
}

main();
