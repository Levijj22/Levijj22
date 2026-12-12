import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const sans = Geist({ variable: "--font-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "The Cleaning App", template: "%s · The Cleaning App" },
  description: "Rounds, jobs, quotes and invoices for window cleaners.",
  appleWebApp: { capable: true, title: "Cleaning App", statusBarStyle: "default" },
  icons: { apple: "/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#1a72d6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${sans.variable} h-full antialiased`}>
      <body className="min-h-full font-[family-name:var(--font-sans)]">{children}</body>
    </html>
  );
}
