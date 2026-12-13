import { readFile } from "node:fs/promises";
import path from "node:path";
import type { PersonConfig } from "./types";

/** Neutral template sample — not a real client. Used only when no person.json / secret is set. */
export const TEMPLATE_SAMPLE: PersonConfig = {
  isSample: true,
  instanceId: "template-sample",
  displayName: "Sample Chart (replace me)",
  eyebrow: "Private natal almanac",
  greeting: "Replace this sample with your person’s birth data before publishing.",
  appTitle: "Private Birth Chart",
  date: "1961-07-01",
  time: "19:45",
  timeZone: "Europe/London",
  latitude: 52.8299,
  longitude: 0.513,
  placeLabel: "Sample place (Sandringham, England)",
  houseSystem: "placidus",
  theme: {
    accent: "#d6ba78",
    accentHot: "#f0d7a0",
    sea: "#3d8f9c",
  },
  sections: {
    chart: true,
    reading: true,
    forecast: true,
    health: true,
  },
  healthLens: true,
  forecastDays: 400,
};

function asBool(v: unknown, fallback: boolean): boolean {
  if (typeof v === "boolean") return v;
  return fallback;
}

function parseConfig(raw: unknown): PersonConfig {
  if (!raw || typeof raw !== "object") throw new Error("Person config must be an object");
  const c = raw as Record<string, unknown>;
  const required = ["displayName", "date", "time", "timeZone", "latitude", "longitude", "placeLabel"] as const;
  for (const key of required) {
    if (c[key] == null || c[key] === "") throw new Error(`Person config missing ${key}`);
  }

  const themeRaw = (c.theme as Record<string, unknown> | undefined) ?? {};
  const sectionsRaw = (c.sections as Record<string, unknown> | undefined) ?? {};

  return {
    isSample: asBool(c.isSample, false),
    instanceId: c.instanceId != null ? String(c.instanceId) : undefined,
    displayName: String(c.displayName),
    eyebrow: c.eyebrow != null ? String(c.eyebrow) : undefined,
    greeting: c.greeting != null ? String(c.greeting) : undefined,
    appTitle: c.appTitle != null ? String(c.appTitle) : undefined,
    date: String(c.date),
    time: String(c.time),
    timeZone: String(c.timeZone),
    latitude: Number(c.latitude),
    longitude: Number(c.longitude),
    placeLabel: String(c.placeLabel),
    houseSystem: (c.houseSystem as PersonConfig["houseSystem"]) || "placidus",
    theme: {
      accent: themeRaw.accent != null ? String(themeRaw.accent) : undefined,
      accentHot: themeRaw.accentHot != null ? String(themeRaw.accentHot) : undefined,
      sea: themeRaw.sea != null ? String(themeRaw.sea) : undefined,
    },
    sections: {
      chart: sectionsRaw.chart === undefined ? undefined : Boolean(sectionsRaw.chart),
      reading: sectionsRaw.reading === undefined ? undefined : Boolean(sectionsRaw.reading),
      forecast: sectionsRaw.forecast === undefined ? undefined : Boolean(sectionsRaw.forecast),
      health: sectionsRaw.health === undefined ? undefined : Boolean(sectionsRaw.health),
    },
    healthLens: c.healthLens === undefined ? true : Boolean(c.healthLens),
    forecastDays:
      c.forecastDays != null && Number.isFinite(Number(c.forecastDays))
        ? Math.max(30, Math.min(800, Number(c.forecastDays)))
        : 400,
  };
}

export async function loadPersonConfig(): Promise<PersonConfig> {
  // Private publish: PERSON_CONFIG (preferred) or legacy BIRTH_CONFIG JSON secret.
  for (const envName of ["PERSON_CONFIG", "BIRTH_CONFIG"] as const) {
    const raw = process.env[envName]?.trim();
    if (!raw) continue;
    try {
      const parsed = parseConfig(JSON.parse(raw));
      return { ...parsed, isSample: false };
    } catch (err) {
      console.error(`Invalid ${envName} secret; trying next source.`, err);
    }
  }

  const root = process.cwd();
  const candidates = [
    path.join(root, "config", "person.json"),
    path.join(root, "config", "birth.json"), // legacy filename
    path.join(root, "config", "person.example.json"),
    path.join(root, "config", "birth.example.json"),
  ];

  for (const file of candidates) {
    try {
      const text = await readFile(file, "utf8");
      const parsed = parseConfig(JSON.parse(text));
      if (file.includes(".example.")) parsed.isSample = true;
      return parsed;
    } catch {
      // try next
    }
  }

  return { ...TEMPLATE_SAMPLE, isSample: true };
}

/** @deprecated */
export const loadBirthConfig = loadPersonConfig;
