import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Private Birth Chart",
  description: "Private natal chart, reading, forecast, and vitality notes.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
