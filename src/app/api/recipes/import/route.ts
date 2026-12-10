import { importRecipe } from "@/lib/recipes/import/import-recipe";
import {
  httpStatusFor,
  importRequestSchema,
  type ImportResponse,
} from "@/lib/recipes/import/response";
import { fetchPage } from "@/lib/recipes/import/safe-fetch";
import { createClient } from "@/lib/supabase/server";

/**
 * POST /api/recipes/import with {"url": "..."}: reads a recipe page and answers with a draft for
 * the review form. Saves nothing; saving goes through the same action as typing a recipe in.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return answer(errorResponse("unauthenticated", "Sign in again to import recipes."));

  // Only JSON. A page on another site can make a signed-in browser send a plain form POST here,
  // but it can't send JSON without the browser asking this site's permission first (CORS),
  // which it won't get. So this one check stops other sites using the importer as you.
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return answer(errorResponse("bad_request", "Send the link as JSON."), 415);
  }
  const body = importRequestSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return answer(errorResponse("bad_request", "Paste a link to import."));

  const result = await importRecipe(body.data.url, {
    fetchPage: (url) => fetchPage(url),
    // Both queries run as the signed-in user, so Row Level Security limits them to their own
    // recipes; the owner filter is there to make that explicit (and to use the index).
    findSaved: async (sourceUrl) => {
      const { data, error } = await supabase
        .from("recipes")
        .select("id, title")
        .eq("owner_id", userId)
        .eq("source_url", sourceUrl)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    countImportsSince: async (since) => {
      const { count, error } = await supabase
        .from("recipes")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", userId)
        .not("source_url", "is", null)
        .gte("created_at", since.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  });
  return answer(result);
}

function errorResponse(code: "unauthenticated" | "bad_request", message: string): ImportResponse {
  return { status: "error", code, message };
}

function answer(response: ImportResponse, status = httpStatusFor(response)) {
  // One person's draft, never to be cached.
  return Response.json(response, { status, headers: { "cache-control": "private, no-store" } });
}
