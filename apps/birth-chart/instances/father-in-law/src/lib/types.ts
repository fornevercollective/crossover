export type HouseSystem = "placidus" | "whole" | "equal" | "koch" | "porphyry" | "regiomontanus";

export type TabId = "chart" | "reading" | "forecast" | "health";

export interface PersonTheme {
  /** Primary accent (CSS color). Default brass. */
  accent?: string;
  /** Brighter accent for headings. */
  accentHot?: string;
  /** Secondary accent (bars / months horizon). */
  sea?: string;
}

export interface PersonSections {
  chart?: boolean;
  reading?: boolean;
  forecast?: boolean;
  health?: boolean;
}

/** Full per-person instance config. Real birth data stays in gitignored person.json or PERSON_CONFIG. */
export interface PersonConfig {
  _comment?: string;
  /** When true, UI shows a Sample data badge. Always true for committed examples. */
  isSample?: boolean;
  /** Stable slug for this instance (e.g. father-in-law). */
  instanceId?: string;

  // —— Branding (no hardcoded person copy in the app) ——
  displayName: string;
  /** Small label above the name. Default: "Private natal almanac". */
  eyebrow?: string;
  /** Optional greeting / supporting line under the birth meta. */
  greeting?: string;
  /** Browser / app title. Defaults to displayName. */
  appTitle?: string;

  // —— Birth data ——
  date: string;
  time: string;
  timeZone: string;
  latitude: number;
  longitude: number;
  placeLabel: string;
  houseSystem?: HouseSystem;

  // —— Presentation ——
  theme?: PersonTheme;
  /** Which nav sections appear. Omitted keys default to true. */
  sections?: PersonSections;
  /**
   * Vitality / health-lens notes. When false, health section is hidden and
   * forecast cards omit healthNote lines. Defaults to true.
   */
  healthLens?: boolean;
  /** How many days ahead to scan for forecast events. Default 400 (~13 months). */
  forecastDays?: number;
}

/** @deprecated Use PersonConfig — kept as an alias for older call sites. */
export type BirthConfig = PersonConfig;

export interface BodyRow {
  body: string;
  lon: number;
  sign: string;
  degInSign: number;
  house: number | null;
  retrograde: boolean;
}

export interface AspectRow {
  a: string;
  b: string;
  type: string;
  orb: number;
  applying?: boolean;
}

export interface ForecastEvent {
  id: string;
  date: string;
  endDate?: string;
  title: string;
  kind: "transit" | "return" | "eclipse" | "retrograde" | "progression";
  horizon: "weeks" | "months" | "year";
  summary: string;
  healthNote?: string;
  bodies?: string[];
}

export interface HealthNotice {
  id: string;
  severity: "watch" | "support" | "context";
  title: string;
  body: string;
  relatedHouses?: number[];
  relatedBodies?: string[];
}

export interface ChartBundle {
  config: PersonConfig;
  utc: string;
  ephemeris: string;
  angles: { asc: number; mc: number; dsc: number; ic: number };
  cusps: number[];
  bodies: BodyRow[];
  aspects: AspectRow[];
  balance: {
    elements: { Fire: number; Earth: number; Air: number; Water: number };
    modalities: { Cardinal: number; Fixed: number; Mutable: number };
  };
  readings: {
    placements: { body: string; title: string; text: string }[];
    houses: { house: number; title: string; text: string }[];
    aspects: { title: string; text: string }[];
  };
  forecast: ForecastEvent[];
  health: HealthNotice[];
  disclaimer: string;
  enabledTabs: TabId[];
}

export function defaultSections(sections?: PersonSections): Required<PersonSections> {
  return {
    chart: sections?.chart !== false,
    reading: sections?.reading !== false,
    forecast: sections?.forecast !== false,
    health: sections?.health !== false,
  };
}

export function enabledTabsFor(config: PersonConfig): TabId[] {
  const s = defaultSections(config.sections);
  const healthOn = config.healthLens !== false && s.health;
  const tabs: TabId[] = [];
  if (s.chart) tabs.push("chart");
  if (s.reading) tabs.push("reading");
  if (s.forecast) tabs.push("forecast");
  if (healthOn) tabs.push("health");
  return tabs.length ? tabs : ["chart"];
}
