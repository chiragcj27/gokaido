/**
 * Gi/uniform sizes come as a base number with an optional fit suffix — "12", "12SP", "12SSP" —
 * which the designer split into two steps (base size, then Standard / SP / SSP) so the picker
 * isn't a wall of 40+ chips. Sizes without those suffixes (S/M/L, 6oz…) aren't split.
 */
export const SIZE_VARIANTS = [
  { suffix: "", label: "Standard" },
  { suffix: "SP", label: "SP" },
  { suffix: "SSP", label: "SSP" },
] as const;

export type SizeVariantSuffix = (typeof SIZE_VARIANTS)[number]["suffix"];

const SUFFIX_PATTERN = /^(.+?)\s*-?\s*(SSP|SP)$/i;

export function splitSize(size: string): { base: string; suffix: SizeVariantSuffix } {
  const match = SUFFIX_PATTERN.exec(size.trim());
  if (!match) return { base: size.trim(), suffix: "" };
  return { base: match[1], suffix: match[2].toUpperCase() as SizeVariantSuffix };
}

export interface GroupedSizes {
  /** Base sizes in the order they first appear. */
  bases: string[];
  /** base → suffix → the original size string, as stored on the variant. */
  lookup: Map<string, Map<SizeVariantSuffix, string>>;
}

/** Returns null when no size carries an SP/SSP suffix, i.e. the flat chip list is the right UI. */
export function groupSizes(sizes: string[]): GroupedSizes | null {
  const lookup = new Map<string, Map<SizeVariantSuffix, string>>();
  let hasSuffix = false;
  for (const size of sizes) {
    const { base, suffix } = splitSize(size);
    if (suffix) hasSuffix = true;
    const variants = lookup.get(base) ?? new Map<SizeVariantSuffix, string>();
    if (!variants.has(suffix)) variants.set(suffix, size);
    lookup.set(base, variants);
  }
  if (!hasSuffix) return null;
  return { bases: [...lookup.keys()], lookup };
}

/** "12SP" → "12 / SP", "12" → "12 / Standard"; ungrouped sizes are shown as they are. */
export function sizeLabel(size: string, grouped: GroupedSizes | null) {
  if (!grouped || !size) return size;
  const { base, suffix } = splitSize(size);
  const variant = SIZE_VARIANTS.find((v) => v.suffix === suffix);
  return `${base} / ${variant?.label ?? suffix}`;
}
