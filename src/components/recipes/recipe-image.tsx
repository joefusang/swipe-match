"use client";

import { cn } from "cn";
import { useState } from "react";
import { RecipePlaceholder } from "@/components/recipes/recipe-placeholder";
import type { Cuisine } from "@/lib/vocab";

/**
 * A recipe photo, or the placeholder when there is none or it fails to load.
 *
 * A plain <img> rather than next/image. Imported photos can come from any website, and next/image
 * only serves images from domains listed in advance. It would also fetch every photo through our
 * own server, which is extra cost and lets anyone make our server request arbitrary addresses.
 *
 * - loading="lazy": photos further down the list load only as you scroll to them.
 * - referrerPolicy="no-referrer": the other site is not told which page asked for the photo.
 * - alt="": the title is always shown next to the photo, so reading it out would repeat it.
 */
export function RecipeImage({
  src,
  cuisine,
  className,
}: {
  src: string | null;
  cuisine: Cuisine | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) return <RecipePlaceholder cuisine={cuisine} className={className} />;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- see the comment above
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      // A photo can fail before React is ready to hear about it (onError fired during page load).
      // complete with no width means the browser already gave up on it.
      ref={(img) => {
        if (img?.complete && img.naturalWidth === 0) setFailed(true);
      }}
      className={cn("bg-muted object-cover", className)}
    />
  );
}
