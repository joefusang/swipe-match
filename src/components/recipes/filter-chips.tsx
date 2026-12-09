import { cn } from "cn";
import Link from "next/link";
import {
  MAX_MINUTES,
  recipesHref,
  toggleFilter,
  type MaxMinutes,
  type RecipeFilters,
} from "@/lib/recipes/filters";
import {
  CUISINE_LABELS,
  DIET_TAGS,
  DIET_TAG_LABELS,
  MAIN_PROTEIN_LABELS,
  type Cuisine,
  type MainProtein,
} from "@/lib/vocab";

const TIME_LABELS: Record<MaxMinutes, string> = { 30: "30 min or less", 60: "1 hour or less" };

/**
 * Rows of filter chips. Each chip is an ordinary link to the library with that filter switched on
 * (or off, if it is already on). No JavaScript state: the URL is the state, and the server renders
 * the filtered list. The selected chip is marked with aria-current so screen readers announce it.
 */
export function FilterChips({
  filters,
  cuisines,
  proteins,
}: {
  filters: RecipeFilters;
  cuisines: Cuisine[];
  proteins: MainProtein[];
}) {
  return (
    <div className="flex flex-col gap-2">
      <ChipRow label="Time">
        {MAX_MINUTES.map((minutes) => (
          <Chip
            key={minutes}
            href={recipesHref(toggleFilter(filters, "time", minutes))}
            selected={filters.time === minutes}
          >
            {TIME_LABELS[minutes]}
          </Chip>
        ))}
      </ChipRow>
      <ChipRow label="Diet">
        {DIET_TAGS.map((tag) => (
          <Chip
            key={tag}
            href={recipesHref(toggleFilter(filters, "diet", tag))}
            selected={filters.diet === tag}
          >
            {DIET_TAG_LABELS[tag]}
          </Chip>
        ))}
      </ChipRow>
      {cuisines.length > 1 && (
        <ChipRow label="Cuisine">
          {cuisines.map((cuisine) => (
            <Chip
              key={cuisine}
              href={recipesHref(toggleFilter(filters, "cuisine", cuisine))}
              selected={filters.cuisine === cuisine}
            >
              {CUISINE_LABELS[cuisine]}
            </Chip>
          ))}
        </ChipRow>
      )}
      {proteins.length > 1 && (
        <ChipRow label="Protein">
          {proteins.map((protein) => (
            <Chip
              key={protein}
              href={recipesHref(toggleFilter(filters, "protein", protein))}
              selected={filters.protein === protein}
            >
              {MAIN_PROTEIN_LABELS[protein]}
            </Chip>
          ))}
        </ChipRow>
      )}
    </div>
  );
}

/**
 * One line per group, scrolling sideways when the chips do not fit. The label sits at the start
 * of the line rather than above it, so all four groups fit above the list on a small phone.
 */
function ChipRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    // Negative margin plus padding lets the row scroll right to the screen edge.
    <div
      role="group"
      aria-label={label}
      className="-mx-4 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-4"
    >
      {/* aria-hidden: the group's aria-label already names it for screen readers. */}
      <span aria-hidden className="w-14 shrink-0 text-xs font-medium text-muted-foreground">
        {label}
      </span>
      {children}
    </div>
  );
}

function Chip({
  href,
  selected,
  children,
}: {
  href: string;
  selected: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      // Keep the page where it is: tapping a chip should not jump back to the top.
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        selected
          ? "border-primary bg-primary text-primary-foreground"
          : "bg-background hover:bg-muted",
      )}
    >
      {children}
    </Link>
  );
}
