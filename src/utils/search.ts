/**
 * Builds a PostgREST `or` filter that matches expenses whose description contains the text, or
 * whose category is one of `categoryIds`.
 */
export function buildTextFilter(text: string, categoryIds: string[]) {
  // Match %, _ and backslash literally instead of as LIKE wildcards.
  const pattern = `%${text.replace(/[\\%_]/g, '\\$&')}%`;
  // Inside `or`, quotes protect commas and brackets; quotes and backslashes need escaping.
  const quoted = `"${pattern.replace(/[\\"]/g, '\\$&')}"`;

  const conditions = [`description.ilike.${quoted}`];
  if (categoryIds.length > 0) conditions.push(`category_id.in.(${categoryIds.join(',')})`);
  return conditions.join(',');
}
