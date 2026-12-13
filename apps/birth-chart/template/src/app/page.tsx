import { AppShell } from "../components/AppShell";
import { buildChartBundle } from "../lib/astro";
import { loadPersonConfig } from "../lib/loadPersonConfig";

export const dynamic = "force-dynamic";

export default async function Page() {
  const config = await loadPersonConfig();
  const bundle = await buildChartBundle(config);
  return <AppShell initial={bundle} />;
}
