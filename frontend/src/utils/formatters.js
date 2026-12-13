/**
 * Replaces underscores with hyphens in user-facing codes, status badges, role tags,
 * permission identifiers, and category labels while keeping display text legible.
 */
export function hyphenateCode(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/_/g, '-');
}
