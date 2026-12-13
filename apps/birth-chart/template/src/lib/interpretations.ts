/** Plain-language natal interpretations — electional/timing tone + vitality lens, no herbal advice. */

const SIGN_TONE: Record<string, string> = {
  Aries: "initiating heat, courage, and a need to move first",
  Taurus: "steady appetite, sensory grounding, and protective persistence",
  Gemini: "curious exchange, mental agility, and dual rhythms",
  Cancer: "protective memory, emotional tides, and nest-building care",
  Leo: "heart-centered expression, pride in craft, and generous warmth",
  Virgo: "discernment, craftsmanship, and a drive to refine the daily order",
  Libra: "relational balance, aesthetic judgment, and negotiated peace",
  Scorpio: "depth work, regenerative intensity, and loyal focus",
  Sagittarius: "horizon-seeking faith, candid teaching, and restless meaning",
  Capricorn: "long-game structure, sober ambition, and earned authority",
  Aquarius: "principled detachment, future-minded reform, and group ideals",
  Pisces: "porous empathy, imaginal devotion, and dissolving boundaries",
};

const BODY_ROLE: Record<string, string> = {
  Sun: "core vitality and life direction",
  Moon: "emotional weather, habits, and restorative needs",
  Mercury: "perception, speech, and how information is metabolized",
  Venus: "attraction, ease, and what soothes the nervous system",
  Mars: "drive, heat, assertion, and recovery after effort",
  Jupiter: "growth appetite, morale, and where luck asks for faith",
  Saturn: "limits, time, responsibility, and durable scaffolding",
  Uranus: "awakening shocks, liberation, and sudden course corrections",
  Neptune: "idealism, fog, compassion, and imaginal longing",
  Pluto: "compulsion, composting, and irreversible change",
  "North Node": "developmental stretch — the unfamiliar growth edge",
  Ascendant: "the rising mask — how life is entered and how others meet you first",
  MC: "public vocation, reputation peak, and the mountain you climb in daylight",
};

const HOUSE_LENS: Record<number, string> = {
  1: "embodiment, temperament, and the way you occupy a room",
  2: "resources, self-worth, and what you keep close",
  3: "local mind, siblings/neighbors, and short circuits of thought",
  4: "roots, private shelter, and ancestral weather",
  5: "play, romance, creativity, and risk taken for joy",
  6: "daily labor, habits, skill, and the body's maintenance rhythm",
  7: "one-to-one bonds, contracts, and mirrored partners",
  8: "shared stakes, endings, intimacy, and regenerating after loss",
  9: "belief, long journeys, teachers, and the larger map",
  10: "vocation, authority, and how the world titles you",
  11: "allies, audiences, and future-facing hopes",
  12: "retreat, unseen labor, dreams, and what must be released",
};

const ASPECT_LENS: Record<string, string> = {
  conjunction: "fuses two drives into one continuous signature — potent, hard to separate",
  opposition: "asks for conscious polarity and honest negotiation across a spectrum",
  trine: "opens an easy channel; gifts flow when you actually use them",
  square: "creates productive friction that demands skillful effort",
  sextile: "offers opportunity that answers when you knock",
};

export function placementInterpretation(body: string, sign: string, house?: number): string {
  const role = BODY_ROLE[body] ?? "this chart factor";
  const tone = SIGN_TONE[sign] ?? "its sign's character";
  const houseBit =
    house != null
      ? ` Expressed through House ${house} (${HOUSE_LENS[house]}), the placement times where this signature shows up in lived chapters.`
      : "";
  return `${body} in ${sign} colors ${role} with ${tone}.${houseBit} Read it as a durable temperament note — electional astrology applied to one life — rather than a fixed fate.`;
}

export function houseInterpretation(house: number, tenants: string[]): string {
  const lens = HOUSE_LENS[house] ?? "this life area";
  const who = tenants.length
    ? ` Occupied by ${tenants.join(", ")}, so those planetary agendas are especially loud here.`
    : " Even without a natal planet, the cusp sign and rulers still shape this terrain.";
  return `House ${house} describes ${lens}.${who} In a timing lens, transits through this house mark chapters when that life area is “on the clock.”`;
}

export function aspectInterpretation(a: string, type: string, b: string): string {
  const lens = ASPECT_LENS[type] ?? "links these two principles";
  return `${a} ${type} ${b} ${lens}. Watch how ${a}'s agenda and ${b}'s agenda collaborate or compete when progressions and outer-planet transits press the pattern.`;
}

export function transitPrediction(
  transitBody: string,
  aspect: string,
  natalBody: string,
  houseHint?: number,
): { summary: string; healthNote?: string } {
  const hard = aspect === "square" || aspect === "opposition" || aspect === "conjunction";
  const soft = aspect === "trine" || aspect === "sextile";
  const houseBit = houseHint ? ` (touching natal House ${houseHint} themes)` : "";

  let summary = `Transit ${transitBody} ${aspect} natal ${natalBody}${houseBit}. `;
  if (transitBody === "Saturn") {
    summary += hard
      ? "A sobering checkpoint — responsibilities clarify, pace slows, and results prefer patience over haste."
      : "Steady scaffolding arrives; good for committing to a durable practice or boundary.";
  } else if (transitBody === "Jupiter") {
    summary += soft || aspect === "conjunction"
      ? "Morale and appetite for growth expand — say yes selectively so expansion stays digestible."
      : "Growth pressure may overstretch; widen the map without abandoning the body clock.";
  } else if (transitBody === "Uranus") {
    summary += "Expect pattern breaks and sudden updates; leave slack in the schedule for surprises.";
  } else if (transitBody === "Neptune") {
    summary += hard
      ? "Edges blur — verify facts, protect sleep, and beware of idealizing exhaustion."
      : "Imagination and compassion thicken; channel the fog into rest and art, not confusion.";
  } else if (transitBody === "Pluto") {
    summary += "A deep composting transit — power dynamics and attachments may be rewritten.";
  } else if (transitBody === "Mars") {
    summary += "Heat and initiative spike; dose effort, then recover.";
  } else {
    summary += "A meaningful weather system for this natal signature.";
  }

  const vitalityBodies = new Set(["Sun", "Moon", "Mars", "Saturn", "Neptune"]);
  const vitalityHouses = houseHint === 6 || houseHint === 8 || houseHint === 12;
  let healthNote: string | undefined;
  if (
    (vitalityBodies.has(transitBody) || vitalityBodies.has(natalBody) || vitalityHouses) &&
    (hard || transitBody === "Mars" || transitBody === "Saturn" || transitBody === "Neptune")
  ) {
    healthNote =
      "Vitality note (symbolic): favor sleep, pacing, and honest limits while this transit peaks — not a medical diagnosis.";
  }

  return { summary, healthNote };
}
