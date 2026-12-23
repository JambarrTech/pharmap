import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PharMap",
    short_name: "PharMap",
    description: "Pharmacies de garde et santé à Tivaouane",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#F7FAF8",
    theme_color: "#064E4A",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
