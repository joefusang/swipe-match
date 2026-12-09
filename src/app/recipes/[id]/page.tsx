import { ChevronLeft, ExternalLink, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { PeanutNotice } from "@/components/recipes/peanut-warning";
import { RecipeImage } from "@/components/recipes/recipe-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/lib/auth/require-user";
import { formatMinutes } from "@/lib/recipes/format";
import { getRecipe } from "@/lib/recipes/queries";
import { CUISINE_LABELS, DIET_TAG_LABELS, MAIN_PROTEIN_LABELS } from "@/lib/vocab";

/**
 * generateMetadata (for the page title) and the page both need the recipe. React's cache() makes
 * the second call within one request reuse the first one's result instead of querying again.
 */
const loadRecipe = cache(async (id: string) => {
  const { supabase, userId } = await requireOnboardedUser();
  return getRecipe(supabase, id, userId);
});

export async function generateMetadata({ params }: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const recipe = await loadRecipe((await params).id);
  return { title: recipe?.title ?? "Recipe not found" };
}

export default async function RecipePage({ params }: PageProps<"/recipes/[id]">) {
  const recipe = await loadRecipe((await params).id);
  // Missing and "someone else's" look the same: see getRecipe.
  if (!recipe) notFound();

  const times = [
    { label: "Serves", value: String(recipe.servings) },
    { label: "Prep", minutes: recipe.prep_minutes },
    { label: "Cook", minutes: recipe.cook_minutes },
    { label: "Total", minutes: recipe.total_minutes },
  ].flatMap(({ label, value, minutes }) => {
    if (value) return [{ label, value }];
    return minutes != null ? [{ label, value: formatMinutes(minutes) }] : [];
  });

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <Link
          href="/recipes"
          className="-ml-1 flex w-fit items-center gap-0.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Recipes
        </Link>
        {recipe.is_yours && (
          <Button asChild variant="outline" className="h-9">
            <Link href={`/recipes/${recipe.id}/edit`}>
              <Pencil aria-hidden />
              Edit
            </Link>
          </Button>
        )}
      </div>

      <RecipeImage
        src={recipe.image_url}
        cuisine={recipe.cuisine}
        className="aspect-video w-full rounded-2xl text-6xl"
      />

      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{recipe.title}</h1>
        {recipe.description && <p className="text-muted-foreground">{recipe.description}</p>}
        <div className="flex flex-wrap gap-1">
          {recipe.cuisine && recipe.cuisine !== "other" && (
            <Badge variant="outline">{CUISINE_LABELS[recipe.cuisine]}</Badge>
          )}
          {recipe.main_protein && recipe.main_protein !== "none" && (
            <Badge variant="outline">{MAIN_PROTEIN_LABELS[recipe.main_protein]}</Badge>
          )}
          {recipe.diet_tags.map((tag) => (
            <Badge key={tag} variant="secondary">
              {DIET_TAG_LABELS[tag]}
            </Badge>
          ))}
        </div>
      </div>

      {recipe.contains_peanuts && <PeanutNotice />}

      <dl className="flex gap-2 rounded-xl bg-muted/60 p-3 text-center">
        {times.map(({ label, value }) => (
          <div key={label} className="flex flex-1 flex-col gap-0.5">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm font-medium">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="ingredients-heading" className="flex flex-col gap-2">
        <h2 id="ingredients-heading" className="text-xl font-semibold">
          Ingredients
        </h2>
        <ul className="flex flex-col divide-y">
          {recipe.ingredients.map((line, index) => (
            <li key={index} className="py-2">
              {line}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="method-heading" className="flex flex-col gap-3">
        <h2 id="method-heading" className="text-xl font-semibold">
          Method
        </h2>
        <ol className="flex flex-col gap-4">
          {recipe.instructions.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span
                aria-hidden
                className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground"
              >
                {index + 1}
              </span>
              <p className="pt-0.5">{step}</p>
            </li>
          ))}
        </ol>
      </section>

      {recipe.source_url && (
        <a
          href={recipe.source_url}
          target="_blank"
          // noopener stops the other site controlling this tab; noreferrer hides where you came from.
          rel="noopener noreferrer"
          className="flex w-fit items-center gap-1.5 text-sm underline underline-offset-4"
        >
          View the original on {recipe.source_name ?? new URL(recipe.source_url).hostname}
          <ExternalLink aria-hidden className="size-3.5" />
        </a>
      )}
    </main>
  );
}
