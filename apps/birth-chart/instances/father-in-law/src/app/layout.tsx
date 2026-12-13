import type { Metadata } from "next";
import { loadPersonConfig } from "../lib/loadPersonConfig";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const config = await loadPersonConfig();
  const title = config.appTitle?.trim() || config.displayName || "Private Birth Chart";
  return {
    title,
    description: "Private natal chart, reading, forecast, and vitality notes.",
    robots: { index: false, follow: false },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
