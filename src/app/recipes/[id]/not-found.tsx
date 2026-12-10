import Link from "next/link";
import { Button } from "@/components/ui/button";

/** Shown when notFound() is called on a recipe page. */
export default function RecipeNotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 px-6 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Recipe not found</h1>
      <p className="text-muted-foreground">
        It may have been deleted, or the link may be wrong. Recipes other people have added are only
        visible to them for now.
      </p>
      <Button asChild variant="outline" className="h-12 text-base">
        <Link href="/recipes">Back to recipes</Link>
      </Button>
    </main>
  );
}
