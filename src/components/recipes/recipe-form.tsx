"use client";

import { cn } from "cn";
import { createContext, use, useActionState, useId, useMemo, useState } from "react";
import { saveRecipe } from "@/app/recipes/actions";
import { PeanutNotice } from "@/components/recipes/peanut-warning";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { mentionsPeanuts } from "@/lib/recipes/allergens";
import { formatAmount } from "@/lib/recipes/format";
import {
  RECIPE_FORM_FIELDS,
  type RecipeFormField,
  type RecipeFormState,
  type RecipeFormValues,
} from "@/lib/recipes/form";
import { ingredientsFromText } from "@/lib/recipes/schemas";
import {
  AISLE_LABELS,
  CUISINES,
  CUISINE_LABELS,
  DIET_TAGS,
  DIET_TAG_LABELS,
  MAIN_PROTEINS,
  MAIN_PROTEIN_LABELS,
} from "@/lib/vocab";

/**
 * Adding and editing a recipe. Most fields are ordinary uncontrolled inputs: the browser keeps
 * their values and submits them. If the save fails, the server sends back what was typed and the
 * fields show it again (React resets a form after its action runs, back to these defaultValues).
 *
 * The title and ingredients are held in React state too, so the preview and the peanut warning
 * can update as you type.
 */
export function RecipeForm({
  initialValues,
  submitLabel,
  missing = [],
}: {
  initialValues: RecipeFormValues;
  submitLabel: string;
  /** Fields an imported page didn't provide, marked so the person knows to fill them in. */
  missing?: readonly RecipeFormField[];
}) {
  const [state, formAction, pending] = useActionState<RecipeFormState, FormData>(saveRecipe, {
    values: initialValues,
  });
  const { values, error, fieldErrors = {} } = state;

  // Two forms can be on the page at once (an imported recipe being checked, and the "Type it in"
  // tab), so every id gets this form's own prefix to stay unique.
  const prefix = useId();
  const ids = (name: string) => `${prefix}${name}`;

  const [title, setTitle] = useState(values.title);
  const [ingredientsText, setIngredientsText] = useState(values.ingredients);
  // The same parser the server uses, so the preview shows what will be saved.
  const preview = useMemo(() => ingredientsFromText(ingredientsText), [ingredientsText]);
  const containsPeanuts = mentionsPeanuts(title) || mentionsPeanuts(ingredientsText);

  /** Accessibility wiring shared by every field: its error, and the hint that explains it. */
  const describe = (field: RecipeFormField, hint = false) => ({
    "aria-invalid": fieldErrors[field] ? true : undefined,
    "aria-describedby":
      [hint && ids(`${field}-hint`), fieldErrors[field] && ids(`${field}-error`)]
        .filter(Boolean)
        .join(" ") || undefined,
  });

  const problems = RECIPE_FORM_FIELDS.flatMap((field) => {
    const message = fieldErrors[field];
    return message ? [{ field, message }] : [];
  });

  return (
    <FieldIds value={ids}>
      <MissingFields value={new Set(missing)}>
        <form action={formAction} className="flex flex-col gap-6" noValidate>
          <input type="hidden" name="id" value={values.id} />
          {/* Where an imported recipe came from. Not editable, but kept when you save changes. */}
          <input type="hidden" name="source_name" value={values.source_name} />

          <Field field="title" label="Title" error={fieldErrors.title}>
            <Input
              id={ids("title")}
              name="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              autoCapitalize="sentences"
              required
              className="h-11"
              {...describe("title")}
            />
          </Field>

          <Field
            field="description"
            label="Description"
            optional
            hint="A line about the dish, shown under the title."
            error={fieldErrors.description}
          >
            <Textarea
              id={ids("description")}
              name="description"
              defaultValue={values.description}
              rows={2}
              {...describe("description", true)}
            />
          </Field>

          <Field field="servings" label="Serves" error={fieldErrors.servings}>
            <NumberInput
              name="servings"
              defaultValue={values.servings}
              className="w-24"
              {...describe("servings")}
            />
          </Field>

          <fieldset className="flex flex-col gap-2" aria-describedby={ids("times-hint")}>
            <legend className="text-sm font-medium">
              Time, in minutes <span className="font-normal text-muted-foreground">(optional)</span>
            </legend>
            <p id={ids("times-hint")} className="-mt-1 text-sm text-muted-foreground">
              Leave the total blank and it&apos;s worked out from prep and cook.
            </p>
            <div className="grid grid-cols-3 gap-3">
              <Field field="prep_minutes" label="Prep" error={fieldErrors.prep_minutes}>
                <NumberInput
                  name="prep_minutes"
                  defaultValue={values.prep_minutes}
                  {...describe("prep_minutes")}
                />
              </Field>
              <Field field="cook_minutes" label="Cook" error={fieldErrors.cook_minutes}>
                <NumberInput
                  name="cook_minutes"
                  defaultValue={values.cook_minutes}
                  {...describe("cook_minutes")}
                />
              </Field>
              <Field field="total_minutes" label="Total" error={fieldErrors.total_minutes}>
                <NumberInput
                  name="total_minutes"
                  defaultValue={values.total_minutes}
                  {...describe("total_minutes")}
                />
              </Field>
            </div>
          </fieldset>

          <div className="grid grid-cols-2 gap-4">
            {/* Native selects: on iPhone they open the system picker wheel. */}
            <Field field="cuisine" label="Cuisine" error={fieldErrors.cuisine}>
              <select
                id={ids("cuisine")}
                name="cuisine"
                defaultValue={values.cuisine}
                className={SELECT_CLASSES}
                {...describe("cuisine")}
              >
                <option value="">Not set</option>
                {CUISINES.map((cuisine) => (
                  <option key={cuisine} value={cuisine}>
                    {CUISINE_LABELS[cuisine]}
                  </option>
                ))}
              </select>
            </Field>
            <Field field="main_protein" label="Main protein" error={fieldErrors.main_protein}>
              <select
                id={ids("main_protein")}
                name="main_protein"
                defaultValue={values.main_protein}
                className={SELECT_CLASSES}
                {...describe("main_protein")}
              >
                <option value="">Not set</option>
                {MAIN_PROTEINS.map((protein) => (
                  <option key={protein} value={protein}>
                    {MAIN_PROTEIN_LABELS[protein]}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <fieldset
            className="flex flex-col gap-2"
            aria-describedby={ids("diet_tags-hint")}
            id={ids("diet_tags")}
            tabIndex={-1}
          >
            <legend className="text-sm font-medium">Diet</legend>
            <p id={ids("diet_tags-hint")} className="-mt-1 text-sm text-muted-foreground">
              Tick the strictest that fits: vegan dishes show up under vegetarian too.
            </p>
            <div className="flex flex-wrap gap-2">
              {DIET_TAGS.map((tag) => (
                // The checkbox is visually hidden but still focusable and announced; the pill
                // next to it shows its state (peer-checked) and focus (peer-focus-visible).
                <label key={tag} className="relative">
                  <input
                    type="checkbox"
                    name="diet_tags"
                    value={tag}
                    defaultChecked={values.diet_tags.includes(tag)}
                    className="peer sr-only"
                  />
                  <span className="inline-flex h-9 cursor-pointer items-center rounded-full border px-3.5 text-sm peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50">
                    {DIET_TAG_LABELS[tag]}
                  </span>
                </label>
              ))}
            </div>
            {fieldErrors.diet_tags && (
              <FieldError field="diet_tags" message={fieldErrors.diet_tags} />
            )}
          </fieldset>

          <Field
            field="ingredients"
            label="Ingredients"
            hint="One per line, as the recipe writes them, for example: 2 x 400g tins chickpeas, drained"
            error={fieldErrors.ingredients}
          >
            <Textarea
              id={ids("ingredients")}
              name="ingredients"
              value={ingredientsText}
              onChange={(event) => setIngredientsText(event.target.value)}
              rows={8}
              className="min-h-40"
              {...describe("ingredients", true)}
            />
          </Field>

          {containsPeanuts && <PeanutNotice />}

          {preview.length > 0 && (
            <section
              aria-labelledby={ids("preview-heading")}
              className="flex flex-col gap-2 rounded-xl border p-3"
            >
              <h2 id={ids("preview-heading")} className="text-sm font-medium">
                How the app reads them
              </h2>
              <p className="text-xs text-muted-foreground">
                Used for shopping lists. If a line is read wrongly, reword it: the line itself is
                always saved exactly as you typed it.
              </p>
              <ul className="flex flex-col divide-y text-sm">
                {preview.map((ingredient, index) => (
                  <li key={index} className="flex items-baseline gap-3 py-1.5">
                    <span className="w-20 shrink-0 font-medium">
                      {formatAmount(ingredient.quantity, ingredient.quantity_max, ingredient.unit)}
                    </span>
                    <span className="min-w-0 flex-1">
                      {ingredient.name}
                      {ingredient.note && (
                        <span className="text-muted-foreground">, {ingredient.note}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {ingredient.is_pantry_staple ? "Cupboard" : AISLE_LABELS[ingredient.aisle]}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <Field
            field="instructions"
            label="Method"
            hint="One step per line. Numbers at the start of a line are added for you, so you can leave them in or out."
            error={fieldErrors.instructions}
          >
            <Textarea
              id={ids("instructions")}
              name="instructions"
              defaultValue={values.instructions}
              rows={8}
              className="min-h-40"
              {...describe("instructions", true)}
            />
          </Field>

          <Field
            field="image_url"
            label="Photo link"
            optional
            hint="The web address of a photo of the dish."
            error={fieldErrors.image_url}
          >
            <Input
              id={ids("image_url")}
              name="image_url"
              type="url"
              inputMode="url"
              defaultValue={values.image_url}
              placeholder="https://"
              className="h-11"
              {...describe("image_url", true)}
            />
          </Field>

          <Field
            field="source_url"
            label="Original recipe link"
            optional
            hint="Where the recipe comes from, so you can find it again."
            error={fieldErrors.source_url}
          >
            <Input
              id={ids("source_url")}
              name="source_url"
              type="url"
              inputMode="url"
              defaultValue={values.source_url}
              placeholder="https://"
              className="h-11"
              {...describe("source_url", true)}
            />
          </Field>

          {(problems.length > 0 || error) && (
            // Next to the save button, where your eyes are after tapping it. Each problem links to
            // its field. role="alert" makes screen readers announce it straight away.
            <div
              role="alert"
              className="flex flex-col gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm"
            >
              <p className="font-medium text-destructive">
                {problems.length > 0 ? "The recipe wasn't saved. Check:" : error}
              </p>
              {problems.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {/* Each message names its field ("Add at least one step."), so no label is needed. */}
                  {problems.map(({ field, message }) => (
                    <li key={field}>
                      <a href={`#${ids(field)}`} className="underline underline-offset-4">
                        {message}
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <Button type="submit" disabled={pending} className="h-12 text-base">
            {pending ? "Saving…" : submitLabel}
          </Button>
        </form>
      </MissingFields>
    </FieldIds>
  );
}

/** Turns a field name into this form's id for it (see useId above). */
const FieldIds = createContext((name: string) => name);

const MissingFields = createContext<ReadonlySet<RecipeFormField>>(new Set());

const SELECT_CLASSES =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30";

function Field({
  field,
  label,
  optional = false,
  hint,
  error,
  children,
}: {
  field: RecipeFormField;
  label: string;
  optional?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  const ids = use(FieldIds);
  const isMissing = use(MissingFields).has(field);
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={ids(field)}>
        {label}
        {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
        {isMissing && (
          <span className="font-normal text-amber-700 dark:text-amber-400">Not on the page</span>
        )}
      </Label>
      {hint && (
        <p id={ids(`${field}-hint`)} className="-mt-1 text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {children}
      {error && <FieldError field={field} message={error} />}
    </div>
  );
}

function FieldError({ field, message }: { field: RecipeFormField; message: string }) {
  const ids = use(FieldIds);
  return (
    <p id={ids(`${field}-error`)} className="text-sm text-destructive">
      {message}
    </p>
  );
}

/** A whole-number box. inputMode brings up the number pad on iPhone. */
function NumberInput({
  name,
  defaultValue,
  className,
  ...props
}: { name: RecipeFormField; defaultValue: string } & React.ComponentProps<"input">) {
  const ids = use(FieldIds);
  return (
    <Input
      id={ids(name)}
      name={name}
      defaultValue={defaultValue}
      inputMode="numeric"
      className={cn("h-11", className)}
      {...props}
    />
  );
}
