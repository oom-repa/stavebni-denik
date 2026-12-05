import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stavební deník",
    short_name: "Deník",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f5f4",
    theme_color: "#f59e0b",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
