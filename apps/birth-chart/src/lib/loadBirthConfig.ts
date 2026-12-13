import { readFile } from "node:fs/promises";
import path from "node:path";
import type { BirthConfig } from "./types";

const EXAMPLE: BirthConfig = {
  isSample: true,
  displayName: "Sample Chart (replace me)",
  date: "1961-07-01",
  time: "19:45",
  timeZone: "Europe/London",
  latitude: 52.8299,
  longitude: 0.513,
  placeLabel: "Sandringham, Norfolk, England",
  houseSystem: "placidus",
};

function parseConfig(raw: unknown): BirthConfig {
  if (!raw || typeof raw !== "object") throw new Error("Birth config must be an object");
  const c = raw as Record<string, unknown>;
  const required = ["displayName", "date", "time", "timeZone", "latitude", "longitude", "placeLabel"] as const;
  for (const key of required) {
    if (c[key] == null || c[key] === "") throw new Error(`Birth config missing ${key}`);
  }
  return {
    isSample: Boolean(c.isSample),
    displayName: String(c.displayName),
    date: String(c.date),
    time: String(c.time),
    timeZone: String(c.timeZone),
    latitude: Number(c.latitude),
    longitude: Number(c.longitude),
    placeLabel: String(c.placeLabel),
    houseSystem: (c.houseSystem as BirthConfig["houseSystem"]) || "placidus",
  };
}

export async function loadBirthConfig(): Promise<BirthConfig> {
  // Private publish: set BIRTH_CONFIG to a JSON string (Cursor secret). Never commit real data.
  if (process.env.BIRTH_CONFIG?.trim()) {
    try {
      const parsed = parseConfig(JSON.parse(process.env.BIRTH_CONFIG));
      return { ...parsed, isSample: false };
    } catch (err) {
      console.error("Invalid BIRTH_CONFIG secret; falling back.", err);
    }
  }

  const root = process.cwd();
  const candidates = [
    path.join(root, "config", "birth.json"),
    path.join(root, "config", "birth.example.json"),
  ];

  for (const file of candidates) {
    try {
      const text = await readFile(file, "utf8");
      const parsed = parseConfig(JSON.parse(text));
      if (file.endsWith("birth.example.json")) parsed.isSample = true;
      return parsed;
    } catch {
      // try next
    }
  }

  return { ...EXAMPLE };
}
