"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EMPTY_RECIPE_FORM } from "@/lib/recipes/form";
import { linkFromText } from "@/lib/recipes/import/link";
import {
  importResponseSchema,
  TYPE_IT_IN_CODES,
  type ImportDraft,
  type ImportResponse,
} from "@/lib/recipes/import/response";

type Tab = "import" | "manual";

/**
 * The Add page's two ways in: import from a link (the default), or type it in.
 *
 * Both tabs stay mounted (forceMount) and the inactive one is only hidden, so switching tabs
 * never throws away what you've typed or the recipe you're checking.
 */
export function AddRecipe() {
  const [tab, setTab] = useState<Tab>("import");
  // "Type it in" starts empty, or with the link filled in after a failed import. Changing the
  // key starts a fresh form with those values.
  const [manual, setManual] = useState({ key: 0, values: EMPTY_RECIPE_FORM });

  function typeItIn(url: string) {
    setManual(({ key }) => ({ key: key + 1, values: { ...EMPTY_RECIPE_FORM, source_url: url } }));
    setTab("manual");
  }

  return (
    <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)} className="gap-6">
      <TabsList className="h-11 w-full">
        <TabsTrigger value="import" className="h-full text-base">
          Import from a link
        </TabsTrigger>
        <TabsTrigger value="manual" className="h-full text-base">
          Type it in
        </TabsTrigger>
      </TabsList>
      <TabsContent value="import" forceMount className="text-base data-[state=inactive]:hidden">
        <ImportFromLink onTypeItIn={typeItIn} />
      </TabsContent>
      <TabsContent value="manual" forceMount className="text-base data-[state=inactive]:hidden">
        <RecipeForm key={manual.key} initialValues={manual.values} submitLabel="Save recipe" />
      </TabsContent>
    </Tabs>
  );
}

type Problem = Extract<ImportResponse, { status: "error" }>;

function ImportFromLink({ onTypeItIn }: { onTypeItIn: (url: string) => void }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [existing, setExisting] = useState<{ id: string; title: string } | null>(null);
  const [draft, setDraft] = useState<{ key: number; draft: ImportDraft } | null>(null);

  async function getRecipe(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProblem(null);
    setExisting(null);
    const url = linkFromText(text);
    if (!url) {
      setProblem({
        status: "error",
        code: "bad_url",
        message: "That doesn't look like a link. Paste one starting with https://",
      });
      return;
    }

    setLoading(true);
    const result = await requestImport(url);
    setLoading(false);
    if (result.status === "draft")
      setDraft((previous) => ({ key: (previous?.key ?? 0) + 1, draft: result }));
    else if (result.status === "existing") setExisting(result);
    else setProblem(result);
  }

  if (draft) {
    const { values, missing } = draft.draft;
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-4">
          <h2 className="font-medium">Check the recipe, then save it</h2>
          <p className="text-sm text-muted-foreground">
            Filled in from {values.source_name}. Fix anything that looks odd
            {missing.length > 0 && ", and fill in anything marked “Not on the page”"}.
          </p>
          <Button
            type="button"
            variant="outline"
            className="h-10 w-fit"
            onClick={() => setDraft(null)}
          >
            Use a different link
          </Button>
        </div>
        <RecipeForm
          key={draft.key}
          initialValues={values}
          missing={missing}
          submitLabel="Save recipe"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* noValidate: the link is checked by linkFromText, which also accepts what the browser's
          own url check refuses, such as a pasted "example.com/recipe" or text around a link. */}
      <form onSubmit={getRecipe} className="flex flex-col gap-3" aria-busy={loading} noValidate>
        <Label htmlFor="recipe-link">Recipe link</Label>
        <p id="recipe-link-hint" className="-mt-1 text-sm text-muted-foreground">
          Copy the address of a recipe page and paste it here. Most big recipe sites work.
        </p>
        <Input
          id="recipe-link"
          value={text}
          onChange={(event) => setText(event.target.value)}
          type="url"
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          enterKeyHint="go"
          placeholder="https://"
          className="h-11"
          aria-describedby="recipe-link-hint"
          aria-invalid={
            problem?.code === "bad_url" || problem?.code === "blocked" ? true : undefined
          }
        />
        <Button type="submit" disabled={loading} className="h-12 text-base">
          {loading ? (
            <>
              <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
              Reading the recipe…
            </>
          ) : (
            "Get recipe"
          )}
        </Button>
      </form>

      {existing && (
        <div role="status" className="flex flex-col gap-2 rounded-xl border p-4 text-sm">
          <p>You&apos;ve already saved this recipe.</p>
          <Link
            href={`/recipes/${existing.id}`}
            className="font-medium underline underline-offset-4"
          >
            Open {existing.title}
          </Link>
        </div>
      )}

      {problem && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm"
        >
          <p className="text-destructive">{problem.message}</p>
          {problem.url && TYPE_IT_IN_CODES.has(problem.code) && (
            <Button
              type="button"
              variant="outline"
              className="h-10 w-fit"
              onClick={() => onTypeItIn(problem.url!)}
            >
              Type it in instead
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** Calls the import route. Anything unexpected becomes a plain "try again" problem. */
async function requestImport(url: string): Promise<ImportResponse> {
  try {
    const response = await fetch("/api/recipes/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url }),
    });
    // The answer crosses a boundary, so it is checked rather than trusted.
    const parsed = importResponseSchema.safeParse(await response.json());
    if (parsed.success) return parsed.data;
  } catch {
    // offline, or the answer wasn't JSON
  }
  return {
    status: "error",
    code: "fetch_failed",
    message: "Something went wrong. Check your connection and try again.",
    url,
  };
}
