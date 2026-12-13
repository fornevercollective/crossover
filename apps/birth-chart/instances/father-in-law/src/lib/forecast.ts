import {
  positions,
  progressedBodies,
  saturnReturn,
  searchLongitudeCrossings,
  transits,
  type NatalSource,
} from "@zodiacs/engine";
import { solarReturn } from "@zodiacs/engine/techniques";
import type { BodyRow, ForecastEvent } from "./types";
import { houseForLongitude, normalizeLon } from "./astro-shared";
import { transitPrediction } from "./interpretations";

const OUTER = ["Saturn", "Jupiter", "Uranus", "Neptune", "Pluto"] as const;
const ASPECT_ANGLES: { type: string; angle: number; orb: number }[] = [
  { type: "conjunction", angle: 0, orb: 2.5 },
  { type: "sextile", angle: 60, orb: 2 },
  { type: "square", angle: 90, orb: 2.5 },
  { type: "trine", angle: 120, orb: 2.5 },
  { type: "opposition", angle: 180, orb: 2.5 },
];

function daysFrom(now: Date, n: number): Date {
  return new Date(now.getTime() + n * 86400000);
}

function isoDay(d: Date | string): string {
  const x = typeof d === "string" ? new Date(d) : d;
  return x.toISOString().slice(0, 10);
}

function horizonFor(date: Date, now: Date): ForecastEvent["horizon"] {
  const days = (date.getTime() - now.getTime()) / 86400000;
  if (days <= 45) return "weeks";
  if (days <= 180) return "months";
  return "year";
}

function angleDelta(a: number, b: number): number {
  let d = Math.abs(normalizeLon(a) - normalizeLon(b));
  if (d > 180) d = 360 - d;
  return d;
}

function findAspect(transitLon: number, natalLon: number) {
  const d = angleDelta(transitLon, natalLon);
  for (const a of ASPECT_ANGLES) {
    if (Math.abs(d - a.angle) <= a.orb) {
      return { type: a.type, orb: Math.abs(d - a.angle) };
    }
  }
  return null;
}

function sampleDates(now: Date, forecastDays: number): Date[] {
  const out: Date[] = [];
  for (let i = 0; i <= forecastDays; i += 7) out.push(daysFrom(now, i));
  return out;
}

export async function buildForecast(args: {
  natal: NatalSource;
  natalBodies: BodyRow[];
  angles: { asc: number; mc: number };
  cusps: number[];
  utc: string;
  now: Date;
  /** Days ahead to scan. Default 400. */
  forecastDays?: number;
}): Promise<ForecastEvent[]> {
  const { natal, natalBodies, cusps, utc, now } = args;
  const forecastDays = args.forecastDays ?? 400;
  const events: ForecastEvent[] = [];
  const natalByName = new Map(natalBodies.map((b) => [b.body, b]));

  // Weekly transit snapshots → outer planet hits to natal
  const seen = new Set<string>();
  for (const when of sampleDates(now, forecastDays)) {
    const sky = positions(when);
    for (const bodyName of OUTER) {
      const t = sky.find((p) => p.body === bodyName);
      if (!t) continue;
      for (const natalBody of natalBodies) {
        if (["North Node", "South Node"].includes(natalBody.body) && bodyName !== "Saturn") continue;
        const hit = findAspect(t.lon, natalBody.lon);
        if (!hit) continue;
        if (hit.orb > 1.8 && !["conjunction", "opposition", "square"].includes(hit.type)) continue;
        const key = `${bodyName}-${hit.type}-${natalBody.body}-${isoDay(when).slice(0, 7)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const house = houseForLongitude(natalBody.lon, cusps);
        const { summary, healthNote } = transitPrediction(bodyName, hit.type, natalBody.body, house);
        const date = when;
        events.push({
          id: key,
          date: isoDay(date),
          title: `${bodyName} ${hit.type} natal ${natalBody.body}`,
          kind: "transit",
          horizon: horizonFor(date, now),
          summary,
          healthNote,
          bodies: [bodyName, natalBody.body],
        });
      }
      // Hits to Asc/MC
      for (const [label, lon] of [
        ["Ascendant", args.angles.asc],
        ["MC", args.angles.mc],
      ] as const) {
        const hit = findAspect(t.lon, lon);
        if (!hit || hit.orb > 1.5) continue;
        const key = `${bodyName}-${hit.type}-${label}-${isoDay(when).slice(0, 7)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const { summary, healthNote } = transitPrediction(bodyName, hit.type, label);
        events.push({
          id: key,
          date: isoDay(when),
          title: `${bodyName} ${hit.type} ${label}`,
          kind: "transit",
          horizon: horizonFor(when, now),
          summary,
          healthNote,
          bodies: [bodyName, label],
        });
      }
    }
  }

  // Saturn return seasons overlapping the next year
  try {
    const sr = saturnReturn(natal);
    const windowEnd = daysFrom(now, forecastDays + 30).getTime();
    for (const season of sr.seasons ?? []) {
      const first = new Date(season.first);
      const last = new Date(season.last);
      if (last.getTime() < now.getTime() - 30 * 86400000) continue;
      if (first.getTime() > windowEnd) continue;
      events.push({
        id: `saturn-return-${season.index}`,
        date: isoDay(first),
        endDate: isoDay(last),
        title: `Saturn return season #${season.index}`,
        kind: "return",
        horizon: horizonFor(first > now ? first : now, now),
        summary:
          "Saturn revisits its natal degree — a structural rite of passage. Expect clearer duties, pruned obligations, and a sober rewrite of what “adulthood” means now.",
        healthNote:
          "Vitality note (symbolic): joint, bone, and fatigue metaphors often travel with Saturn — prioritize rest architecture, not heroics.",
        bodies: ["Saturn"],
      });
    }
  } catch {
    // ignore if returns cannot be computed
  }

  // Jupiter return via longitude crossing of natal Jupiter
  const natJup = natalByName.get("Jupiter");
  if (natJup) {
    try {
      const crosses = searchLongitudeCrossings(
        "Jupiter",
        natJup.lon,
        isoDay(now),
        isoDay(daysFrom(now, forecastDays)),
      );
      for (const c of crosses.crossings ?? []) {
        const at = new Date(c.at);
        events.push({
          id: `jupiter-return-${isoDay(at)}`,
          date: isoDay(at),
          title: "Jupiter return crossing",
          kind: "return",
          horizon: horizonFor(at, now),
          summary:
            "Jupiter returns to its natal longitude — a morale and meaning refresh. Opportunities widen; keep expansion sized to the nervous system.",
          bodies: ["Jupiter"],
        });
      }
    } catch {
      // ignore
    }
  }

  // Solar return near birthday
  try {
    const srChart = solarReturn(natal, daysFrom(now, 60));
    const when = new Date(srChart.instant);
    if (!Number.isNaN(when.getTime())) {
      events.push({
        id: `solar-return-${isoDay(when)}`,
        date: isoDay(when),
        title: "Solar return season",
        kind: "return",
        horizon: horizonFor(when.getTime() >= now.getTime() ? when : now, now),
        summary:
          "The Sun returns to its natal degree — a personal new year. Review vocation tempo, vitality budget, and the story you tell about the next twelve months.",
        bodies: ["Sun"],
      });
    }
  } catch {
    const parts = utc.slice(0, 10).split("-").map(Number);
    const m = parts[1];
    const d = parts[2];
    let anniversary = new Date(Date.UTC(now.getUTCFullYear(), m - 1, d, 12));
    if (anniversary.getTime() < now.getTime() - 5 * 86400000) {
      anniversary = new Date(Date.UTC(now.getUTCFullYear() + 1, m - 1, d, 12));
    }
    events.push({
      id: `solar-anniversary-${isoDay(anniversary)}`,
      date: isoDay(anniversary),
      title: "Birthday / solar year threshold",
      kind: "return",
      horizon: horizonFor(anniversary, now),
      summary:
        "Around the solar year threshold, life reviews its plotline. Useful for electional-style planning of the personal year ahead.",
      bodies: ["Sun"],
    });
  }

  // Retrograde stations for Mercury/Venus/Mars/outer via speed sign flips (sampled)
  const stationBodies = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"];
  let prevSpeeds: Record<string, number> | null = null;
  for (const when of sampleDates(now, forecastDays)) {
    const sky = positions(when);
    const speeds: Record<string, number> = {};
    for (const name of stationBodies) {
      const row = sky.find((p) => p.body === name);
      if (!row) continue;
      const speed = typeof row.speed === "number" ? row.speed : row.retrograde ? -1 : 1;
      speeds[name] = speed;
      if (prevSpeeds && prevSpeeds[name] != null) {
        const flipped =
          (prevSpeeds[name] >= 0 && speeds[name] < 0) || (prevSpeeds[name] < 0 && speeds[name] >= 0);
        if (flipped) {
          const goingRx = speeds[name] < 0;
          const key = `station-${name}-${isoDay(when)}`;
          if (!seen.has(key)) {
            seen.add(key);
            events.push({
              id: key,
              date: isoDay(when),
              title: `${name} ${goingRx ? "stations retrograde" : "stations direct"}`,
              kind: "retrograde",
              horizon: horizonFor(when, now),
              summary: goingRx
                ? `${name} turns retrograde — review, revise, and revisit rather than forcing brand-new launches in this planet's domain.`
                : `${name} turns direct — stored decisions can move forward with clearer traction.`,
              bodies: [name],
            });
          }
        }
      }
    }
    prevSpeeds = speeds;
  }

  // Eclipse proxies: New/Full Moon near nodal axis (approx)
  try {
    const node = natalByName.get("North Node");
    for (let i = 0; i <= forecastDays; i += 1) {
      if (i % 3 !== 0) continue;
      const when = daysFrom(now, i);
      const sky = positions(when);
      const sun = sky.find((p) => p.body === "Sun");
      const moon = sky.find((p) => p.body === "Moon");
      const nn = sky.find((p) => p.body === "North Node");
      if (!sun || !moon || !nn) continue;
      const syzygy = angleDelta(sun.lon, moon.lon);
      const isNew = syzygy < 8;
      const isFull = Math.abs(syzygy - 180) < 8;
      if (!isNew && !isFull) continue;
      const nearNode =
        angleDelta(sun.lon, nn.lon) < 15 ||
        angleDelta(sun.lon, normalizeLon(nn.lon + 180)) < 15 ||
        angleDelta(moon.lon, nn.lon) < 15;
      if (!nearNode) continue;
      const key = `eclipse-${isNew ? "solar" : "lunar"}-${isoDay(when)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const house = houseForLongitude(isNew ? sun.lon : moon.lon, cusps);
      events.push({
        id: key,
        date: isoDay(when),
        title: `${isNew ? "Solar" : "Lunar"} eclipse window (approx.)`,
        kind: "eclipse",
        horizon: horizonFor(when, now),
        summary: `${isNew ? "Solar" : "Lunar"} eclipse weather near the nodal axis${node ? "" : ""}, landing around House ${house} themes. Eclipse chapters often close one storyline and open another — favor clear commitments over foggy promises.`,
        healthNote:
          "Vitality note (symbolic): eclipse windows reward simpler schedules and earlier nights.",
        bodies: ["Sun", "Moon", "North Node"],
      });
    }
  } catch {
    // ignore
  }

  // Secondary progressions: progressed Moon sign changes / aspects in the year
  try {
    const start = progressedBodies(utc, now);
    const end = progressedBodies(utc, daysFrom(now, Math.min(forecastDays, 365)));
    const pMoon0 = start.find((b) => b.body === "Moon");
    const pMoon1 = end.find((b) => b.body === "Moon");
    if (pMoon0 && pMoon1) {
      const s0 = Math.floor(normalizeLon(pMoon0.lon) / 30);
      const s1 = Math.floor(normalizeLon(pMoon1.lon) / 30);
      if (s0 !== s1) {
        events.push({
          id: `prog-moon-sign-${isoDay(now)}`,
          date: isoDay(daysFrom(now, 90)),
          title: "Progressed Moon changes sign (this year)",
          kind: "progression",
          horizon: "months",
          summary:
            "The secondary progressed Moon shifts elemental weather — emotional needs and restorative habits re-tune for a multi-month chapter.",
          bodies: ["Moon"],
        });
      }
    }
    // Progressed Sun aspect to natal angles within year (coarse monthly)
    const months = Math.max(1, Math.ceil(forecastDays / 30));
    for (let m = 0; m <= months; m++) {
      const when = daysFrom(now, m * 30);
      if (when.getTime() > daysFrom(now, forecastDays).getTime()) break;
      const prog = progressedBodies(utc, when);
      const pSun = prog.find((b) => b.body === "Sun");
      if (!pSun) continue;
      for (const [label, lon] of [
        ["Ascendant", args.angles.asc],
        ["MC", args.angles.mc],
        ["natal Sun", natalByName.get("Sun")!.lon],
      ] as const) {
        const hit = findAspect(pSun.lon, lon);
        if (!hit || hit.orb > 1) continue;
        const key = `prog-sun-${hit.type}-${label}`;
        if (seen.has(key)) continue;
        seen.add(key);
        events.push({
          id: key,
          date: isoDay(when),
          title: `Progressed Sun ${hit.type} ${label}`,
          kind: "progression",
          horizon: horizonFor(when, now),
          summary: `Secondary progressed Sun ${hit.type} ${label} — a slow identity development note. These are background currents, not one-day shocks.`,
          bodies: ["Sun", label],
        });
      }
    }
  } catch {
    // ignore
  }

  // Today snapshot for context
  try {
    const today = transits(natal, now);
    const top = (today.aspects ?? [])
      .filter((a: { type: string }) => ["conjunction", "square", "opposition", "trine"].includes(a.type))
      .slice(0, 3);
    for (const a of top) {
      const key = `today-${a.a}-${a.type}-${a.b}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const { summary, healthNote } = transitPrediction(a.a, a.type, a.b);
      events.push({
        id: key,
        date: isoDay(now),
        title: `Current: ${a.a} ${a.type} natal ${a.b}`,
        kind: "transit",
        horizon: "weeks",
        summary,
        healthNote,
        bodies: [a.a, a.b],
      });
    }
  } catch {
    // ignore
  }

  // Prefer one card per title family (drop near-duplicate weekly samples / "Current:" twins)
  const deduped: ForecastEvent[] = [];
  const titleSeen = new Set<string>();
  const sorted = events
    .filter((e) => new Date(e.date).getTime() <= daysFrom(now, forecastDays).getTime())
    .sort((a, b) => a.date.localeCompare(b.date));
  for (const e of sorted) {
    const family = e.title.replace(/^Current:\s*/i, "").toLowerCase();
    if (titleSeen.has(family)) continue;
    titleSeen.add(family);
    deduped.push(e);
  }
  return deduped.slice(0, 48);
}
