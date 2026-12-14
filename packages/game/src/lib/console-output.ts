/** Preserve the original output and attach optional opaque references.
 * The application owns the interpretation of domain identifiers.
 */
export type ReferenceResolver = (text: string) => readonly string[];
export function describeOutput(lines: readonly string[], resolve: ReferenceResolver) {
  return lines.map((text) => ({ text, references: [...new Set(resolve(text))] }));
}
