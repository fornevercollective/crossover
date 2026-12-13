import type { AspectRow, BodyRow, ForecastEvent, HealthNotice } from "./types";
import { ELEMENTS } from "./astro-shared";

/** Traditional body-area rulership by sign — reflective only, not medical. */
const SIGN_BODY_AREA: Record<string, string> = {
  Aries: "head and initiating heat",
  Taurus: "throat, jaw, and sensory appetite",
  Gemini: "lungs, hands, and nervous messaging",
  Cancer: "stomach, chest, and protective mood",
  Leo: "heart center and radiant stamina",
  Virgo: "digestion, craft, and daily order",
  Libra: "kidneys, lumbar balance, and relational ease",
  Scorpio: "reproductive/eliminative intensity and regenerative cycles",
  Sagittarius: "hips, thighs, and long-range morale",
  Capricorn: "bones, knees, and structural load-bearing",
  Aquarius: "circulation, ankles, and collective rhythm",
  Pisces: "feet, lymph, and porous boundaries",
};

function bodyArea(sign: string): string {
  return SIGN_BODY_AREA[sign] ?? "the whole-system tempo of its sign";
}

function elementOf(sign: string): string {
  return (ELEMENTS as Record<string, string>)[sign] ?? "mixed";
}

export function buildHealthNotices(args: {
  bodies: BodyRow[];
  aspects: AspectRow[];
  cusps: number[];
  ascSign: string;
  forecast: ForecastEvent[];
}): HealthNotice[] {
  const { bodies, aspects, ascSign, forecast } = args;
  const notices: HealthNotice[] = [];

  notices.push({
    id: "disclaimer-top",
    severity: "context",
    title: "How to read these notes",
    body: "These are astrological vitality metaphors — traditional sign/house rulership language applied as reflection. They are not diagnoses, prescriptions, or medical advice. No herbs or remedies are suggested.",
  });

  notices.push({
    id: "asc-body",
    severity: "context",
    title: `Rising sign body metaphor — ${ascSign}`,
    body: `With ${ascSign} rising, traditional correspondence points to ${bodyArea(ascSign)}. Treat this as a poetic lens for self-observation, not a clinical map.`,
  });

  const sixth = bodies.filter((b) => b.house === 6);
  const eighth = bodies.filter((b) => b.house === 8);
  const twelfth = bodies.filter((b) => b.house === 12);

  if (sixth.length) {
    notices.push({
      id: "house-6",
      severity: "support",
      title: "Sixth-house emphasis — daily maintenance",
      body: `${sixth.map((b) => b.body).join(", ")} in the 6th highlights craft, habit, and the body's maintenance rhythm. Electional tip: schedule demanding work when energy is honestly available, and protect recovery as part of the craft.`,
      relatedHouses: [6],
      relatedBodies: sixth.map((b) => b.body),
    });
  } else {
    notices.push({
      id: "house-6-empty",
      severity: "context",
      title: "Sixth house (skills & upkeep)",
      body: "No natal planet sits in the 6th, so daily-health themes speak more through the cusp sign and its ruler. Still watch transits through the 6th for maintenance chapters.",
      relatedHouses: [6],
    });
  }

  if (eighth.length) {
    notices.push({
      id: "house-8",
      severity: "watch",
      title: "Eighth-house emphasis — regeneration & shared stress",
      body: `${eighth.map((b) => b.body).join(", ")} in the 8th can mark deep regenerative cycles and shared emotional/financial load. Hard transits here ask for honest pacing around intensity — not fear.`,
      relatedHouses: [8],
      relatedBodies: eighth.map((b) => b.body),
    });
  }

  if (twelfth.length) {
    notices.push({
      id: "house-12",
      severity: "watch",
      title: "Twelfth-house emphasis — retreat & unseen load",
      body: `${twelfth.map((b) => b.body).join(", ")} in the 12th favors restorative solitude, sleep hygiene, and naming invisible labor. When outer planets press this house, quieter calendars tend to age better than heroic ones.`,
      relatedHouses: [12],
      relatedBodies: twelfth.map((b) => b.body),
    });
  }

  const hardVital = aspects.filter(
    (a) =>
      ["square", "opposition", "conjunction"].includes(a.type) &&
      ((["Saturn", "Mars", "Neptune"].includes(a.a) && ["Sun", "Moon", "Ascendant"].includes(a.b)) ||
        (["Saturn", "Mars", "Neptune"].includes(a.b) && ["Sun", "Moon", "Ascendant"].includes(a.a)) ||
        (["Saturn", "Mars", "Neptune"].includes(a.a) && ["Sun", "Moon"].includes(a.b)) ||
        (["Saturn", "Mars", "Neptune"].includes(a.b) && ["Sun", "Moon"].includes(a.a))),
  );

  for (const a of hardVital.slice(0, 4)) {
    notices.push({
      id: `aspect-${a.a}-${a.type}-${a.b}`,
      severity: "watch",
      title: `Natal ${a.a} ${a.type} ${a.b}`,
      body: `A natal hard link between ${a.a} and ${a.b} often describes a lifelong learning curve around effort, limit, or permeability. When transits reactivate it, reduce unnecessary friction and keep recovery non-negotiable.`,
      relatedBodies: [a.a, a.b],
    });
  }

  const sun = bodies.find((b) => b.body === "Sun");
  const moon = bodies.find((b) => b.body === "Moon");
  const mars = bodies.find((b) => b.body === "Mars");
  if (sun) {
    notices.push({
      id: "sun-area",
      severity: "context",
      title: `Sun in ${sun.sign} — vitality metaphor`,
      body: `Solar signature in ${sun.sign} traditionally resonates with ${bodyArea(sun.sign)} (${elementOf(sun.sign)} element). Support the element’s tempo: Fire needs honest outlets, Earth needs steady fuel, Air needs mental ventilation, Water needs emotional tide room.`,
      relatedBodies: ["Sun"],
    });
  }
  if (moon) {
    notices.push({
      id: "moon-area",
      severity: "support",
      title: `Moon in ${moon.sign} — restoration metaphor`,
      body: `Lunar comfort food (symbolic) points toward ${bodyArea(moon.sign)}. Build routines that actually soothe this Moon rather than performing someone else’s idea of rest.`,
      relatedBodies: ["Moon"],
    });
  }
  if (mars) {
    notices.push({
      id: "mars-area",
      severity: "support",
      title: `Mars in ${mars.sign} — effort & recovery`,
      body: `Mars describes how heat is spent. In ${mars.sign}, watch ${bodyArea(mars.sign)} as a metaphorical stress mirror after over-effort. Dose intensity; celebrate recovery as skill.`,
      relatedBodies: ["Mars"],
    });
  }

  const upcoming = forecast.filter((e) => e.healthNote).slice(0, 6);
  for (const e of upcoming) {
    notices.push({
      id: `forecast-${e.id}`,
      severity: "watch",
      title: `Upcoming — ${e.title}`,
      body: `${e.date}: ${e.healthNote}`,
      relatedBodies: e.bodies,
    });
  }

  return notices;
}
