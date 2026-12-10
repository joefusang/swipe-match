import { ChevronLeft, Plus } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { FilterChips } from "@/components/recipes/filter-chips";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requireOnboardedUser } from "@/lib/auth/require-user";
import { NO_FILTERS, hasFilters, parseFilters, recipesHref } from "@/lib/recipes/filters";
import { getFilterOptions, listRecipes } from "@/lib/recipes/queries";

export const metadata: Metadata = { title: "Recipes" };

export default async function RecipesPage({ searchParams }: PageProps<"/recipes">) {
  const { supabase, userId } = await requireOnboardedUser();
  const filters = parseFilters(await searchParams);

  // Two independent queries, so run them at the same time rather than one after the other.
  const [recipes, options] = await Promise.all([
    listRecipes(supabase, filters, userId),
    getFilterOptions(supabase),
  ]);
  const filtered = hasFilters(filters);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6">
      <div className="flex flex-col gap-1">
        {/* The installed app has no browser back button, so every page links back itself. */}
        <Link
          href="/"
          className="-ml-1 flex w-fit items-center gap-0.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Home
        </Link>
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">Recipes</h1>
          <Button asChild className="h-10 px-4">
            {/* Screen readers hear the fuller "Add a recipe"; it still contains the visible word. */}
            <Link href="/recipes/new" aria-label="Add a recipe">
              <Plus aria-hidden />
              Add
            </Link>
          </Button>
        </div>
      </div>

      {/* A GET form: submitting it navigates to /recipes?q=... next/form does that without a
          full page reload. The hidden fields keep any chips that are already selected. */}
      <Form action="/recipes" role="search" className="flex gap-2">
        <Input
          // A new key when the search changes resets the box, for example after "Clear filters".
          key={filters.q ?? ""}
          type="search"
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder="Search by title"
          aria-label="Search recipes"
          enterKeyHint="search"
          className="h-11 text-base"
        />
        {filters.time && <input type="hidden" name="time" value={filters.time} />}
        {filters.diet && <input type="hidden" name="diet" value={filters.diet} />}
        {filters.cuisine && <input type="hidden" name="cuisine" value={filters.cuisine} />}
        {filters.protein && <input type="hidden" name="protein" value={filters.protein} />}
        <Button type="submit" variant="secondary" className="h-11">
          Search
        </Button>
      </Form>

      <FilterChips filters={filters} cuisines={options.cuisines} proteins={options.proteins} />

      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <p>
          {recipes.length} {recipes.length === 1 ? "recipe" : "recipes"}
        </p>
        {filtered && (
          <Link href={recipesHref(NO_FILTERS)} className="underline underline-offset-4">
            Clear filters
          </Link>
        )}
      </div>

      {recipes.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <RecipeCard recipe={recipe} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
          <p className="font-medium">{filtered ? "No recipes match" : "No recipes yet"}</p>
          <p className="text-sm text-muted-foreground">
            {filtered
              ? "Try fewer filters or a different search."
              : "Recipes you add will appear here."}
          </p>
          {filtered && (
            <Button asChild variant="outline">
              <Link href={recipesHref(NO_FILTERS)}>Clear filters</Link>
            </Button>
          )}
        </div>
      )}
    </main>
  );
}
