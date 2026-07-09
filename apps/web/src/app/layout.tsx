import type { Metadata } from "next";
import { branding, faviconUrl, seo } from "@/config/branding";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: seo.title,
    template: `%s | ${branding.companyName}`,
  },
  description: seo.description,
  keywords: seo.keywords,
  icons: { icon: faviconUrl },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const c = branding.colors;
  return (
    <html
      lang={branding.locales.default}
      style={
        {
          "--brand-primary": c.primary,
          "--brand-primary-dark": c.primaryDark,
          "--brand-secondary": c.secondary,
          "--brand-accent": c.accent,
          "--brand-ink": c.ink,
        } as React.CSSProperties
      }
    >
      <body>{children}</body>
    </html>
  );
}
