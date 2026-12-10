"use server";

import { notFound, redirect } from "next/navigation";
import { requireOnboardedUser } from "@/lib/auth/require-user";
import {
  draftInput,
  fieldErrorsFrom,
  formValuesFrom,
  type RecipeFormState,
} from "@/lib/recipes/form";
import { isRecipeId } from "@/lib/recipes/queries";
import { recipeDraftSchema } from "@/lib/recipes/schemas";

// Server actions: functions the browser calls by submitting a form. They run on the server only,
// with the signed-in user's Supabase client, so Row Level Security applies to everything here.

/** Adds a recipe, or saves changes to one of yours, then opens it. */
export async function saveRecipe(
  _previous: RecipeFormState,
  formData: FormData,
): Promise<RecipeFormState> {
  const { supabase } = await requireOnboardedUser();
  const values = formValuesFrom(formData);

  // The same checks the form could have done in the browser, done again here: a request can be
  // crafted by hand, so the server never trusts what it is sent.
  const parsed = recipeDraftSchema.safeParse(draftInput(values));
  if (!parsed.success) return { values, fieldErrors: fieldErrorsFrom(parsed.error) };

  if (values.id !== "" && !isRecipeId(values.id)) return { values, error: NOT_YOURS };

  // save_recipe (see the recipes migration) writes the recipe and its ingredients in one
  // statement, so a failure part way through saves nothing.
  const { ingredients, ...recipe } = parsed.data;
  const { data: savedId, error } = await supabase.rpc("save_recipe", {
    p_recipe: recipe,
    p_ingredients: ingredients,
    p_recipe_id: values.id || undefined,
  });

  if (error) {
    // unique (owner_id, source_url): one recipe per link per person.
    if (error.code === "23505") {
      return {
        values,
        fieldErrors: { source_url: "You've already saved a recipe from this link." },
      };
    }
    // save_recipe raises no_data_found when the recipe is missing or belongs to someone else.
    if (error.code === "P0002") return { values, error: NOT_YOURS };
    console.error("save_recipe failed", error);
    return { values, error: "We couldn't save the recipe. Try again in a moment." };
  }

  redirect(`/recipes/${savedId}`);
}

const NOT_YOURS = "This recipe no longer exists, or it isn't yours to change.";

/** Deletes one of your recipes, then goes back to the library. */
export async function deleteRecipe(formData: FormData): Promise<void> {
  const { supabase } = await requireOnboardedUser();
  const id = formData.get("id");
  if (typeof id !== "string" || !isRecipeId(id)) notFound();

  // RLS only lets you delete your own recipes. Anyone else's matches no rows, which .select()
  // reveals by returning nothing. Its ingredients go too (on delete cascade).
  const { data, error } = await supabase.from("recipes").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) notFound();

  redirect("/recipes");
}
