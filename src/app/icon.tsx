import { ImageResponse } from "next/og";
import { AppIconArt } from "@/components/app-icon-art";

// Next.js turns this file into PNG icons at build time and adds the <link rel="icon"> tags.
// generateImageMetadata makes one icon per entry, served at /icon/192 and /icon/512. The
// manifest (src/app/manifest.ts) points at the same URLs for the home screen icons.

export const contentType = "image/png";

const ICON_SIZES = [192, 512];

export function generateImageMetadata() {
  return ICON_SIZES.map((size) => ({
    id: String(size),
    size: { width: size, height: size },
    contentType,
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const size = Number(await id);
  return new ImageResponse(<AppIconArt size={size} />, { width: size, height: size });
}
