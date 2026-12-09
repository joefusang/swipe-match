/**
 * Placeholder app icon: two stacked recipe cards on a warm gradient, with a heart on the front
 * card. Drawn with plain elements and inline SVG so next/og can render it to PNG at build time,
 * with no image files or fonts to manage.
 *
 * The background fills the whole square and the artwork sits in the middle 60%, so the same
 * image works as a "maskable" icon (Android may crop it to a circle) and on iOS (which rounds
 * the corners itself).
 */
export function AppIconArt({ size }: { size: number }) {
  const card = size * 0.36;
  const radius = size * 0.06;

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "linear-gradient(135deg, #fb923c 0%, #e11d48 100%)",
      }}
    >
      {/* Back card */}
      <div
        style={{
          position: "absolute",
          width: card,
          height: card * 1.3,
          borderRadius: radius,
          background: "rgba(255, 255, 255, 0.45)",
          transform: `translateX(${-size * 0.06}px) rotate(-12deg)`,
        }}
      />
      {/* Front card with a heart */}
      <div
        style={{
          position: "absolute",
          width: card,
          height: card * 1.3,
          borderRadius: radius,
          background: "#ffffff",
          transform: `translateX(${size * 0.05}px) rotate(8deg)`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width={card * 0.55} height={card * 0.55} viewBox="0 0 24 24">
          <path
            fill="#e11d48"
            d="M12 21s-7.5-4.6-9.6-9.1C.9 8.6 3 5 6.5 5c2 0 3.6 1.1 5.5 3.2C13.9 6.1 15.5 5 17.5 5 21 5 23.1 8.6 21.6 11.9 19.5 16.4 12 21 12 21z"
          />
        </svg>
      </div>
    </div>
  );
}
