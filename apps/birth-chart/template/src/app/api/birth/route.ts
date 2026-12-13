import { NextResponse } from "next/server";
import { loadPersonConfig } from "../../../lib/loadPersonConfig";

export const dynamic = "force-dynamic";

/** Non-sensitive meta about the active person config (no full birth dump). */
export async function GET() {
  const config = await loadPersonConfig();
  return NextResponse.json(
    {
      isSample: Boolean(config.isSample),
      instanceId: config.instanceId ?? null,
      displayName: config.displayName,
      placeLabel: config.placeLabel,
      healthLens: config.healthLens !== false,
      forecastDays: config.forecastDays ?? 400,
      hasSecret: Boolean(process.env.PERSON_CONFIG?.trim() || process.env.BIRTH_CONFIG?.trim()),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
