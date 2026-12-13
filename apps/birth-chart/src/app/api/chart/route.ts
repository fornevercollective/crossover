import { NextResponse } from "next/server";
import { buildChartBundle } from "../../../lib/astro";
import { loadBirthConfig } from "../../../lib/loadBirthConfig";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await loadBirthConfig();
    const bundle = await buildChartBundle(config);
    return NextResponse.json(bundle, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Chart failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
