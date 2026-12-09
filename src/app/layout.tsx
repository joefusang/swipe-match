import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// next/font self-hosts the font files at build time, so no request goes to Google at runtime.
const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Swipe Match", template: "%s | Swipe Match" },
  description: "Swipe through recipes together. When you all like the same one, it's a match.",
  applicationName: "Swipe Match",
  // iPhone home screen behaviour. "default" keeps the status bar (clock, battery) as its own
  // strip with dark text. "black-translucent" would let the page run underneath it, but its
  // text is always white, which disappears against a light page.
  appleWebApp: {
    capable: true,
    title: "Swipe Match",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Use the whole screen, including the rounded corners and the home indicator area. The
  // safe-area padding in globals.css then keeps content clear of them.
  viewportFit: "cover",
  // Tints the browser and status bar to match the page in light and dark mode.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
      {/* dvh, not vh: on iPhone, 100vh is taller than the visible area when Safari's toolbars
          are showing, which pushes content off screen. dvh tracks the visible height. */}
      <body className="flex min-h-dvh flex-col safe-area">{children}</body>
    </html>
  );
}
