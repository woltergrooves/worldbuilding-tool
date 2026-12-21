import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Codex — worldbuilding archive",
    short_name: "Codex",
    description: "A private archive for the worlds you build.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3ead6",
    theme_color: "#2a1d14",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
