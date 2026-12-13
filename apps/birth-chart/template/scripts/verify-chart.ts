/**
 * Verify chart math against a known public reference chart
 * (Princess Diana, 1 Jul 1961, 19:45 BST, Sandringham) and a J2000 noon check.
 *
 * Expected ballpark (common published tropical Placidus figures):
 *   Sun ~ Cancer 9°, Moon ~ Aquarius 25°, Asc ~ Sagittarius 18°
 */
import { natalChart } from "@zodiacs/engine";
import { prepareLocalTime, resolveBirth } from "@zodiacs/engine/geo";

const SIGNS = [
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

function lonParts(lon: number) {
  const n = ((lon % 360) + 360) % 360;
  const sign = SIGNS[Math.floor(n / 30)];
  const deg = n - Math.floor(n / 30) * 30;
  return { sign, deg, lon: n };
}

function assertSign(label: string, lon: number, expectedSign: string, expectedDeg: number, tol = 1.5) {
  const p = lonParts(lon);
  const ok = p.sign === expectedSign && Math.abs(p.deg - expectedDeg) <= tol;
  console.log(
    `${ok ? "✓" : "✗"} ${label}: ${p.sign} ${p.deg.toFixed(2)}° (expected ~${expectedSign} ${expectedDeg}° ±${tol})`,
  );
  if (!ok) throw new Error(`Verification failed for ${label}`);
}

async function main() {
  console.log("Ephemeris verification — Diana reference chart");
  await prepareLocalTime("1961-07-01", "Europe/London");
  const birth = resolveBirth({
    date: "1961-07-01",
    time: "19:45",
    timeZone: "Europe/London",
    latitude: 52.8299,
    longitude: 0.513,
    houseSystem: "placidus",
  });
  const chart = natalChart(birth);
  const sun = chart.bodies.find((b) => b.body === "Sun")!;
  const moon = chart.bodies.find((b) => b.body === "Moon")!;
  console.log("UTC:", birth.utc);
  console.log("Ephemeris:", chart.ephemeris);
  assertSign("Sun", sun.lon, "Cancer", 9.6, 1.0);
  assertSign("Moon", moon.lon, "Aquarius", 25.0, 2.0);
  assertSign("Asc", chart.angles!.asc, "Sagittarius", 18.4, 2.0);
  assertSign("MC", chart.angles!.mc, "Libra", 23.0, 2.5);

  console.log("\nJ2000 noon UT sanity (Sun near Capricorn 10°)");
  const j2000 = natalChart({
    utc: "2000-01-01T12:00:00Z",
    latitude: 51.4779,
    longitude: -0.0015,
    houseSystem: "placidus",
  });
  assertSign("Sun J2000", j2000.bodies.find((b) => b.body === "Sun")!.lon, "Capricorn", 10.4, 1.0);

  console.log("\nAll verification checks passed.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
