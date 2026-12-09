import { ImageResponse } from "next/og";
import { AppIconArt } from "@/components/app-icon-art";

// iOS ignores the manifest's icons and uses this 180 x 180 apple-touch-icon for the home screen.
// It must be a square, non-transparent PNG; iOS rounds the corners itself.

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<AppIconArt size={size.width} />, size);
}
