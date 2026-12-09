import Link from "next/link";
import { PeanutBadge } from "@/components/recipes/peanut-warning";
import { RecipeImage } from "@/components/recipes/recipe-image";
import { Badge } from "@/components/ui/badge";
import { formatMinutes } from "@/lib/recipes/format";
import type { RecipeSummary } from "@/lib/recipes/queries";
import { CUISINE_LABELS, DIET_TAG_LABELS, MAIN_PROTEIN_LABELS } from "@/lib/vocab";

/** One row in the library: a thumbnail, the title, a line of facts and the diet badges. */
export function RecipeCard({ recipe }: { recipe: RecipeSummary }) {
  const facts = [
    recipe.total_minutes !== null ? formatMinutes(recipe.total_minutes) : null,
    // "Other" and "No main protein" are useful filters but say nothing on a card, so they are left off.
    recipe.cuisine && recipe.cuisine !== "other" ? CUISINE_LABELS[recipe.cuisine] : null,
    recipe.main_protein && recipe.main_protein !== "none"
      ? MAIN_PROTEIN_LABELS[recipe.main_protein]
      : null,
  ].filter((fact) => fact !== null);

  return (
    <Link
      href={`/recipes/${recipe.id}`}
      className="-mx-2 flex gap-3 rounded-xl p-2 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <RecipeImage
        src={recipe.image_url}
        cuisine={recipe.cuisine}
        className="size-20 shrink-0 rounded-lg text-3xl"
      />
      <div className="flex min-w-0 flex-col justify-center gap-1">
        <h2 className="line-clamp-2 leading-snug font-medium">{recipe.title}</h2>
        {facts.length > 0 && <p className="text-sm text-muted-foreground">{facts.join(" · ")}</p>}
        {(recipe.diet_tags.length > 0 || recipe.contains_peanuts || recipe.is_yours) && (
          <div className="flex flex-wrap gap-1">
            {recipe.contains_peanuts && <PeanutBadge />}
            {recipe.diet_tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {DIET_TAG_LABELS[tag]}
              </Badge>
            ))}
            {recipe.is_yours && <Badge variant="outline">Added by you</Badge>}
          </div>
        )}
      </div>
    </Link>
  );
}
