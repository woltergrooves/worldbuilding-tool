import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Codex, a worldbuilding archive",
    short_name: "Codex",
    description: "A private archive for the worlds you build.",
    start_url: "/",
    display: "standalone",
    background_color: "#dfe4dd",
    theme_color: "#1b2547",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
