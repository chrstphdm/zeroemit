/**
 * File patterns, with no other dependency: the game imports this module on
 * its main thread (`@zeroemit/sim/glob`) without pulling in the simulator.
 */

/**
 * A glob of one path as a regular expression: `*` and `?` stay within a
 * path segment, `{a,b}` is one of the alternatives (not nested). With
 * `capture`, `*` and `?` are groups, as in Nextflow's readPrefix.
 */
export function globToRegex(glob: string, capture: boolean): string {
  let out = "";
  let inBraces = false;
  for (const c of glob) {
    if (c === "*") out += capture ? "([^/]*)" : "[^/]*";
    else if (c === "?") out += capture ? "([^/])" : "[^/]";
    else if (c === "{") {
      out += "(?:";
      inBraces = true;
    } else if (c === "}") {
      out += ")";
      inBraces = false;
    } else if (c === "," && inBraces) out += "|";
    else out += c.replace(/[.+^$()|\\]/g, "\\$&");
  }
  return out;
}
