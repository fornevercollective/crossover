import { AppShell } from "../components/AppShell";
import { buildChartBundle } from "../lib/astro";
import { loadBirthConfig } from "../lib/loadBirthConfig";

export const dynamic = "force-dynamic";

export default async function Page() {
  const config = await loadBirthConfig();
  const bundle = await buildChartBundle(config);
  return <AppShell initial={bundle} />;
}
