import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteRecipe } from "@/app/recipes/actions";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { Button } from "@/components/ui/button";
import { requireOnboardedUser } from "@/lib/auth/require-user";
import { formValuesFromRecipe } from "@/lib/recipes/form";
import { getRecipe } from "@/lib/recipes/queries";

export const metadata: Metadata = { title: "Edit recipe" };

export default async function EditRecipePage({ params }: PageProps<"/recipes/[id]/edit">) {
  const { supabase, userId } = await requireOnboardedUser();
  const recipe = await getRecipe(supabase, (await params).id, userId);
  // Seed recipes are readable but not yours, so they can't be edited either. The database would
  // refuse the save anyway (RLS); this just avoids showing a form that can't work.
  if (!recipe || !recipe.is_yours) notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-4 py-6">
      <div className="flex flex-col gap-1">
        <Link
          href={`/recipes/${recipe.id}`}
          className="-ml-1 flex w-fit items-center gap-0.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft aria-hidden className="size-4" />
          Back to the recipe
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight">Edit recipe</h1>
      </div>

      <RecipeForm initialValues={formValuesFromRecipe(recipe)} submitLabel="Save changes" />

      {/* A <details> element shows the confirm step without any JavaScript: the first tap opens
          it, and only the button inside actually deletes. */}
      <details className="group rounded-xl border border-destructive/30 p-4">
        <summary className="cursor-pointer list-none text-sm font-medium text-destructive [&::-webkit-details-marker]:hidden">
          Delete this recipe
        </summary>
        <form action={deleteRecipe} className="mt-3 flex flex-col gap-3">
          <input type="hidden" name="id" value={recipe.id} />
          <p className="text-sm text-muted-foreground">
            &ldquo;{recipe.title}&rdquo; will be deleted for good. This can&apos;t be undone.
          </p>
          <Button type="submit" variant="destructive" className="h-11">
            Yes, delete it
          </Button>
        </form>
      </details>
    </main>
  );
}
