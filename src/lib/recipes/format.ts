/** 40 becomes "40 min"; 75 becomes "1 hr 15 min"; 120 becomes "2 hr". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

const FRACTIONS: Record<string, string> = {
  "0.25": "¼",
  "0.333": "⅓",
  "0.5": "½",
  "0.667": "⅔",
  "0.75": "¾",
};

/** 0.5 becomes "½", 1.5 becomes "1½", 2 becomes "2" and 0.125 becomes "0.13". */
export function formatQuantity(quantity: number): string {
  const whole = Math.floor(quantity);
  const fraction = FRACTIONS[String(Math.round((quantity - whole) * 1000) / 1000)];
  if (fraction) return whole === 0 ? fraction : `${whole}${fraction}`;
  return String(Math.round(quantity * 100) / 100);
}

/** Units that read as words, with their plurals. The rest are symbols: 400g, 2 tbsp. */
const WORD_UNITS: Record<string, string> = {
  cup: "cups",
  clove: "cloves",
  tin: "tins",
  pinch: "pinches",
  bunch: "bunches",
  piece: "pieces",
};

/**
 * An ingredient's amount, as shown in the form's preview: "400g", "2 tins", "2 to 3 tbsp".
 * Blank when the line has no amount ("salt and pepper").
 */
export function formatAmount(
  quantity: number | null,
  quantityMax: number | null,
  unit: string | null,
): string {
  if (quantity === null) return "";
  const amount =
    quantityMax === null
      ? formatQuantity(quantity)
      : `${formatQuantity(quantity)} to ${formatQuantity(quantityMax)}`;
  if (unit === null) return amount;
  // Metric symbols sit right next to the number, as on British packaging.
  if (["g", "kg", "ml", "l"].includes(unit)) return `${amount}${unit}`;
  const plural = WORD_UNITS[unit] && (quantityMax ?? quantity) > 1 ? WORD_UNITS[unit] : unit;
  return `${amount} ${plural}`;
}
