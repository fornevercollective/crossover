export const SIGNS = [
  "Aries",
  "Taurus",
  "Gemini",
  "Cancer",
  "Leo",
  "Virgo",
  "Libra",
  "Scorpio",
  "Sagittarius",
  "Capricorn",
  "Aquarius",
  "Pisces",
] as const;

export const ELEMENTS = {
  Aries: "Fire",
  Leo: "Fire",
  Sagittarius: "Fire",
  Taurus: "Earth",
  Virgo: "Earth",
  Capricorn: "Earth",
  Gemini: "Air",
  Libra: "Air",
  Aquarius: "Air",
  Cancer: "Water",
  Scorpio: "Water",
  Pisces: "Water",
} as const;

export const MODALITIES = {
  Aries: "Cardinal",
  Cancer: "Cardinal",
  Libra: "Cardinal",
  Capricorn: "Cardinal",
  Taurus: "Fixed",
  Leo: "Fixed",
  Scorpio: "Fixed",
  Aquarius: "Fixed",
  Gemini: "Mutable",
  Virgo: "Mutable",
  Sagittarius: "Mutable",
  Pisces: "Mutable",
} as const;

export const BODY_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
  "North Node": "☊",
  "South Node": "☋",
  Ascendant: "Asc",
  MC: "MC",
};

export const SIGN_GLYPHS: Record<string, string> = {
  Aries: "♈",
  Taurus: "♉",
  Gemini: "♊",
  Cancer: "♋",
  Leo: "♌",
  Virgo: "♍",
  Libra: "♎",
  Scorpio: "♏",
  Sagittarius: "♐",
  Capricorn: "♑",
  Aquarius: "♒",
  Pisces: "♓",
};

export function normalizeLon(lon: number): number {
  const n = lon % 360;
  return n < 0 ? n + 360 : n;
}

export function lonToSign(lon: number): { sign: (typeof SIGNS)[number]; degInSign: number } {
  const n = normalizeLon(lon);
  const idx = Math.floor(n / 30);
  return { sign: SIGNS[idx], degInSign: n - idx * 30 };
}

export function formatDeg(degInSign: number): string {
  const d = Math.floor(degInSign);
  const m = Math.floor((degInSign - d) * 60);
  return `${d}°${String(m).padStart(2, "0")}'`;
}

export function houseForLongitude(lon: number, cusps: number[]): number {
  const L = normalizeLon(lon);
  const c = cusps.map(normalizeLon);
  for (let i = 0; i < 12; i++) {
    const a = c[i];
    const b = c[(i + 1) % 12];
    if (a < b) {
      if (L >= a && L < b) return i + 1;
    } else if (L >= a || L < b) {
      return i + 1;
    }
  }
  return 1;
}
