import type { Metadata, Viewport } from "next";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Taski", template: "%s · Taski" },
  description: "Find someone. Get it done.",
  applicationName: "Taski",
  keywords: ["local services", "Tunisia", "service marketplace", "Taski"],
  openGraph: { type: "website", siteName: "Taski", title: "Taski", description: "Find someone. Get it done." },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#147d50",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html suppressHydrationWarning><body>{children}</body></html>;
}
