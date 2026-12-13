import { natalChart, type NatalSource } from "@zodiacs/engine";
import { prepareLocalTime, resolveBirth } from "@zodiacs/engine/geo";
import type { AspectRow, BodyRow, ChartBundle, PersonConfig } from "./types";
import { enabledTabsFor } from "./types";
import { aspectInterpretation, houseInterpretation, placementInterpretation } from "./interpretations";
import { buildHealthNotices } from "./health";
import { buildForecast } from "./forecast";
import { ELEMENTS, MODALITIES, formatDeg, houseForLongitude, lonToSign } from "./astro-shared";

export * from "./astro-shared";

const MAJOR_ASPECTS = new Set(["conjunction", "opposition", "trine", "square", "sextile"]);

const DISCLAIMER =
  "Astrological reflection only — not medical, psychological, or financial advice. Timing notes about vitality and stress are symbolic metaphors drawn from traditional house and planetary correspondences. Please consult qualified professionals for health decisions.";

function formatEphemeris(ephemeris: unknown): string {
  if (typeof ephemeris === "string") return ephemeris;
  if (ephemeris && typeof ephemeris === "object") {
    const e = ephemeris as { name?: string; version?: string };
    return `${e.name ?? "unknown"}${e.version ? ` ${e.version}` : ""}`.trim();
  }
  return "unknown";
}

export async function resolveNatal(config: PersonConfig) {
  await prepareLocalTime(config.date, config.timeZone);
  const birth = resolveBirth({
    date: config.date,
    time: config.time,
    timeZone: config.timeZone,
    latitude: config.latitude,
    longitude: config.longitude,
    houseSystem: config.houseSystem ?? "placidus",
  });
  const chart = natalChart(birth);
  return { birth, chart };
}

export function toBodyRows(chart: ReturnType<typeof natalChart>): BodyRow[] {
  const cusps = chart.houses?.cusps ?? null;
  return chart.bodies.map((b) => {
    const { sign, degInSign } = lonToSign(b.lon);
    return {
      body: b.body,
      lon: b.lon,
      sign,
      degInSign,
      house: cusps ? houseForLongitude(b.lon, cusps) : null,
      retrograde: Boolean(b.retrograde),
    };
  });
}

export function majorAspects(chart: ReturnType<typeof natalChart>): AspectRow[] {
  return (chart.aspects ?? [])
    .filter((a) => MAJOR_ASPECTS.has(a.type))
    .map((a) => ({
      a: a.a,
      b: a.b,
      type: a.type,
      orb: a.orb,
      applying: a.applying,
    }))
    .sort((x, y) => x.orb - y.orb);
}

export function elementModalityBalance(rows: BodyRow[]) {
  const counted = rows.filter((r) => !["North Node", "South Node"].includes(r.body));
  const elements = { Fire: 0, Earth: 0, Air: 0, Water: 0 };
  const modalities = { Cardinal: 0, Fixed: 0, Mutable: 0 };
  for (const r of counted) {
    const sign = r.sign as keyof typeof ELEMENTS;
    const el = ELEMENTS[sign];
    const mod = MODALITIES[sign];
    if (el) elements[el] += 1;
    if (mod) modalities[mod] += 1;
  }
  return { elements, modalities };
}

export type { ChartBundle };

export async function buildChartBundle(config: PersonConfig, now = new Date()): Promise<ChartBundle> {
  const { birth, chart } = await resolveNatal(config);
  if (!chart.houses?.cusps || !chart.angles) {
    throw new Error("Chart requires a known birth time and place for houses and angles.");
  }

  const bodies = toBodyRows(chart);
  const aspects = majorAspects(chart);
  const balance = elementModalityBalance(bodies);
  const healthLens = config.healthLens !== false;

  const ascSign = lonToSign(chart.angles.asc).sign;
  const mcSign = lonToSign(chart.angles.mc).sign;

  const placements = [
    {
      body: "Ascendant",
      title: `Ascendant in ${ascSign}`,
      text: placementInterpretation("Ascendant", ascSign),
    },
    {
      body: "MC",
      title: `Midheaven in ${mcSign}`,
      text: placementInterpretation("MC", mcSign),
    },
    ...bodies
      .filter((b) => !["South Node"].includes(b.body))
      .map((b) => ({
        body: b.body,
        title: `${b.body} in ${b.sign}${b.house ? `, House ${b.house}` : ""}`,
        text: placementInterpretation(b.body, b.sign, b.house ?? undefined),
      })),
  ];

  const occupiedHouses = [...new Set(bodies.map((b) => b.house).filter(Boolean) as number[])].sort(
    (a, b) => a - b,
  );
  const houses = occupiedHouses.map((h) => {
    const tenants = bodies.filter((b) => b.house === h).map((b) => b.body);
    return {
      house: h,
      title: `House ${h}${tenants.length ? ` — ${tenants.join(", ")}` : ""}`,
      text: houseInterpretation(h, tenants),
    };
  });

  const aspectReadings = aspects.slice(0, 18).map((a) => ({
    title: `${a.a} ${a.type} ${a.b} (orb ${a.orb.toFixed(1)}°)`,
    text: aspectInterpretation(a.a, a.type, a.b),
  }));

  const natalSource = chart as NatalSource;
  const utc =
    typeof birth.utc === "string"
      ? birth.utc
      : birth.utc instanceof Date
        ? birth.utc.toISOString()
        : new Date(birth.utc as string | number).toISOString();

  const forecastDays = config.forecastDays ?? 400;
  let forecast = await buildForecast({
    natal: natalSource,
    natalBodies: bodies,
    angles: chart.angles,
    cusps: chart.houses.cusps,
    utc,
    now,
    forecastDays,
  });

  if (!healthLens) {
    forecast = forecast.map((e) => {
      const { healthNote: _drop, ...rest } = e;
      return rest;
    });
  }

  const health = healthLens
    ? buildHealthNotices({
        bodies,
        aspects,
        cusps: chart.houses.cusps,
        ascSign,
        forecast,
      })
    : [];

  return {
    config,
    utc,
    ephemeris: formatEphemeris(chart.ephemeris),
    angles: chart.angles,
    cusps: chart.houses.cusps,
    bodies,
    aspects,
    balance,
    readings: { placements, houses, aspects: aspectReadings },
    forecast,
    health,
    disclaimer: DISCLAIMER,
    enabledTabs: enabledTabsFor(config),
  };
}

export { natalChart, formatDeg };
