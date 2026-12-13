import { NextResponse } from "next/server";
import { loadBirthConfig } from "../../../lib/loadBirthConfig";

export const dynamic = "force-dynamic";

/** Returns non-sensitive meta about which birth config is active (not full private dump when sample). */
export async function GET() {
  const config = await loadBirthConfig();
  return NextResponse.json(
    {
      isSample: Boolean(config.isSample),
      displayName: config.displayName,
      placeLabel: config.placeLabel,
      hasSecret: Boolean(process.env.BIRTH_CONFIG?.trim()),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
