export type HouseSystem = "placidus" | "whole" | "equal" | "koch" | "porphyry" | "regiomontanus";

export interface BirthConfig {
  isSample?: boolean;
  displayName: string;
  date: string;
  time: string;
  timeZone: string;
  latitude: number;
  longitude: number;
  placeLabel: string;
  houseSystem?: HouseSystem;
  _comment?: string;
}

export type TabId = "chart" | "reading" | "forecast" | "health";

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
  config: BirthConfig;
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
}
