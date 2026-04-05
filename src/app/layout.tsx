import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CurioStack",
  description: "Your curiosity, curated. Your knowledge, stacked.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* SVG favicon — modern browsers (Chrome 80+, Firefox, Edge) */}
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        {/* PNG fallback — Safari, older browsers */}
        <link rel="icon" href="/favicon.png" type="image/png" sizes="128x128" />
        {/* Apple touch icon */}
        <link rel="apple-touch-icon" href="/apple-icon.png" sizes="180x180" />
        <meta name="theme-color" content="#141418" />
      </head>
      <body>{children}</body>
    </html>
  );
}
