import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { requireOnboardedUser } from "@/lib/auth/require-user";
import { EMPTY_RECIPE_FORM } from "@/lib/recipes/form";

export const metadata: Metadata = { title: "Add a recipe" };

export default async function NewRecipePage() {
  await requireOnboardedUser();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <Link
          href="/recipes"
          className="-ml-1 flex w-fit items-center gap-0.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Recipes
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Add a recipe</h1>
        <p className="text-muted-foreground">
          Type it in, or paste the ingredients and method from somewhere else. Only you can see the
          recipes you add.
        </p>
      </div>
      <RecipeForm initialValues={EMPTY_RECIPE_FORM} submitLabel="Save recipe" />
    </main>
  );
}
