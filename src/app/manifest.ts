import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PharMap – Santé près de toi",
    short_name: "PharMap",
    description: "Pharmacies de garde, centres de santé, hôpital et numéros d’urgence à Tivaouane.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5F8F6",
    theme_color: "#0A4D3A",
    lang: "fr",
    dir: "ltr",
    categories: ["health", "medical", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
