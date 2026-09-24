import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return { name: "Taski", short_name: "Taski", description: "Find someone. Get it done.", start_url: "/en", display: "standalone", background_color: "#f7f8fa", theme_color: "#147d50", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] };
}
