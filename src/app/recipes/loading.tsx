/**
 * Shown straight away while a recipes page loads, so a tap always gets an instant response.
 * Next.js wraps the page in a Suspense boundary and swaps this out when the page is ready.
 */
export default function RecipesLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading"
      className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 py-6"
    >
      <div className="h-4 w-14 animate-pulse rounded bg-muted" />
      <div className="h-9 w-40 animate-pulse rounded bg-muted" />
      <div className="h-11 animate-pulse rounded-lg bg-muted" />
      <ul className="flex flex-col gap-4">
        {Array.from({ length: 5 }, (_, index) => (
          <li key={index} className="flex gap-3">
            <div className="size-20 shrink-0 animate-pulse rounded-lg bg-muted" />
            <div className="flex flex-1 flex-col justify-center gap-2">
              <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
