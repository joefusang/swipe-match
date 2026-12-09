import type { MetadataRoute } from "next";

// Served at /manifest.webmanifest. This is what makes "Add to Home Screen" open the app full
// screen (display: standalone) instead of as a Safari tab.

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Swipe Match",
    short_name: "Swipe Match",
    description: "Swipe through recipes together. When you all like the same one, it's a match.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      // Same image: its artwork sits inside the safe zone, so it survives being cropped.
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
