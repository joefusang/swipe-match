import { cn } from "cn";
import { placeholderFor } from "@/lib/recipes/placeholder";
import type { Cuisine } from "@/lib/vocab";

/** Shown instead of a photo: an emoji on a gradient picked by cuisine. Decorative, so hidden from screen readers. */
export function RecipePlaceholder({
  cuisine,
  className,
}: {
  cuisine: Cuisine | null;
  className?: string;
}) {
  const { emoji, className: colours } = placeholderFor(cuisine);
  return (
    <div
      aria-hidden
      className={cn(
        "flex items-center justify-center bg-linear-to-br select-none",
        colours,
        className,
      )}
    >
      {emoji}
    </div>
  );
}
