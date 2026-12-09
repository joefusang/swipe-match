import type { Cuisine } from "@/lib/vocab";

/**
 * What a recipe without a photo shows instead: an emoji on a soft gradient, chosen by cuisine.
 *
 * The class names are written out in full because Tailwind finds the classes to generate by
 * reading the source code. A class assembled at runtime ("from-" + colour) would never be built.
 */
export type Placeholder = { emoji: string; className: string };

const PLACEHOLDERS: Record<Cuisine, Placeholder> = {
  british: {
    emoji: "🥧",
    className: "from-amber-200 to-orange-100 dark:from-amber-900 dark:to-orange-950",
  },
  italian: {
    emoji: "🍝",
    className: "from-red-200 to-amber-100 dark:from-red-900 dark:to-amber-950",
  },
  french: {
    emoji: "🥖",
    className: "from-yellow-200 to-amber-100 dark:from-yellow-900 dark:to-amber-950",
  },
  spanish: {
    emoji: "🥘",
    className: "from-orange-200 to-red-100 dark:from-orange-900 dark:to-red-950",
  },
  greek: { emoji: "🫒", className: "from-lime-200 to-sky-100 dark:from-lime-900 dark:to-sky-950" },
  middle_eastern: {
    emoji: "🧆",
    className: "from-amber-200 to-lime-100 dark:from-amber-900 dark:to-lime-950",
  },
  north_african: {
    emoji: "🍲",
    className: "from-orange-200 to-yellow-100 dark:from-orange-900 dark:to-yellow-950",
  },
  indian: {
    emoji: "🍛",
    className: "from-yellow-200 to-orange-100 dark:from-yellow-900 dark:to-orange-950",
  },
  thai: {
    emoji: "🥥",
    className: "from-emerald-200 to-lime-100 dark:from-emerald-900 dark:to-lime-950",
  },
  chinese: {
    emoji: "🥢",
    className: "from-red-200 to-rose-100 dark:from-red-900 dark:to-rose-950",
  },
  japanese: {
    emoji: "🍣",
    className: "from-rose-200 to-sky-100 dark:from-rose-900 dark:to-sky-950",
  },
  korean: {
    emoji: "🍚",
    className: "from-rose-200 to-orange-100 dark:from-rose-900 dark:to-orange-950",
  },
  vietnamese: {
    emoji: "🍜",
    className: "from-lime-200 to-emerald-100 dark:from-lime-900 dark:to-emerald-950",
  },
  mexican: {
    emoji: "🌮",
    className: "from-lime-200 to-yellow-100 dark:from-lime-900 dark:to-yellow-950",
  },
  caribbean: {
    emoji: "🌶️",
    className: "from-orange-200 to-emerald-100 dark:from-orange-900 dark:to-emerald-950",
  },
  american: { emoji: "🍔", className: "from-sky-200 to-red-100 dark:from-sky-900 dark:to-red-950" },
  other: {
    emoji: "🍽️",
    className: "from-stone-200 to-neutral-100 dark:from-stone-800 dark:to-neutral-900",
  },
};

export function placeholderFor(cuisine: Cuisine | null): Placeholder {
  return PLACEHOLDERS[cuisine ?? "other"];
}
