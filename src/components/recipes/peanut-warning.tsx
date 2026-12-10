import { TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";

// Someone in the group has a peanut allergy. Recipes that mention peanuts (in any of their names:
// see src/lib/recipes/allergens.ts) are flagged wherever they appear. Saving them is still allowed.

/** The small version, for recipe cards. */
export function PeanutBadge() {
  return (
    <Badge variant="destructive">
      <TriangleAlert aria-hidden />
      Contains peanuts
    </Badge>
  );
}

/** The full version, for the recipe page and the recipe form. */
export function PeanutNotice() {
  return (
    <div
      role="note"
      className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
    >
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>
        <strong className="font-semibold">Contains peanuts.</strong> This recipe mentions peanuts.
        Check it before cooking for anyone with a peanut allergy.
      </p>
    </div>
  );
}
