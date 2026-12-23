import type { Metadata, Viewport } from "next";
import { Manrope } from "next/font/google";
import RegisterSW from "@/components/RegisterSW";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PharMap – Santé près de toi",
  description:
    "Pharmacies de garde, centres de santé, hôpital et numéros d’urgence à Tivaouane.",
  applicationName: "PharMap",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "PharMap", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A4D3A",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={manrope.variable}>
      <head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-title" content="PharMap" />
        <link rel="preconnect" href="https://a.tile.openstreetmap.org" />
        <link rel="preconnect" href="https://b.tile.openstreetmap.org" />
        <link rel="preconnect" href="https://c.tile.openstreetmap.org" />
        <script
          dangerouslySetInnerHTML={{
            __html: 'try{document.documentElement.dataset.onboard=localStorage.getItem("pharmap:onboarding:v1")?"done":"pending"}catch(e){document.documentElement.dataset.onboard="done"}',
          }}
        />
      </head>
      <body>
        {children}
        <RegisterSW />
      </body>
    </html>
  );
}
