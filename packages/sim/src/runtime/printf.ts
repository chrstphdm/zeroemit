/**
 * `printf`, as Nextflow runs it (java.util.Formatter), for the conversions
 * whose output does not depend on the machine's locale: `%s %S %d %x %o %n %%`
 * with `-`, `0`, `+` flags, a width and, for text, a precision.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { Decimal, format, isMap, type Value } from "./values.js";

const SPEC = /%(\d+\$)?([-+0# ,(]*)(\d+)?(\.\d+)?([a-zA-Z%])/g;

function classOf(value: Value): string {
  if (typeof value === "string") return "java.lang.String";
  if (value instanceof Decimal) return "java.math.BigDecimal";
  if (typeof value === "boolean") return "java.lang.Boolean";
  throw new UnsupportedFeature("A `%d` given something other than a number, a string or a boolean");
}

/** Java prints a map as `{a=1}`, Groovy as `[a:1]`: `%s` of a map, even inside a list, is refused. */
function holdsMap(value: Value): boolean {
  return isMap(value) || (Array.isArray(value) && value.some(holdsMap));
}

export function printfText(pattern: string, args: Value[]): string {
  // A single list is the list of arguments, as Nextflow's printf takes it (probed).
  const values = args.length === 1 && Array.isArray(args[0]) ? (args[0] as Value[]) : args;
  let next = 0;
  return pattern.replace(SPEC, (whole, position: string | undefined, flags: string, width: string | undefined, precision: string | undefined, conversion: string) => {
    if (conversion === "n") return "\n";
    if (conversion === "%") return "%";
    if (position !== undefined) throw new UnsupportedFeature("An argument index (`%1$s`) in a format");
    if (/[,(# ]/.test(flags)) throw new UnsupportedFeature(`The flag \`${flags}\` in the format \`${whole}\` (its output depends on the machine's locale; use \`-\`, \`0\` or \`+\`)`);
    if (!"sSdxo".includes(conversion)) {
      throw new UnsupportedFeature(`The conversion \`%${conversion}\` of a format (its output depends on the machine's locale or on a Java type; \`%s\`, \`%d\`, \`%x\` and \`%o\` are supported)`);
    }
    if (next >= values.length) throw new ScriptError(`Format specifier '${whole}'`);
    const value = values[next++]!;
    let body: string;
    if (conversion === "s" || conversion === "S") {
      if (value === null) throw new UnsupportedFeature("`%s` given null");
      if (holdsMap(value)) throw new UnsupportedFeature("`%s` given a map (Java prints it as {a=1}; print its values or use `println`)");
      body = format(value);
      if (precision !== undefined) body = body.slice(0, Number(precision.slice(1)));
      if (conversion === "S") body = body.toUpperCase();
      if (flags.includes("0")) throw new ScriptError(`Illegal format flags: ${flags}`);
    } else {
      if (typeof value !== "number") throw new ScriptError(`${conversion} != ${classOf(value)}`);
      if (precision !== undefined) throw new ScriptError(`Illegal format precision ${precision.slice(1)}`);
      if (conversion !== "d" && value < 0) throw new UnsupportedFeature("`%x` or `%o` given a negative number");
      body = conversion === "d" ? String(Math.abs(value)) : value.toString(conversion === "x" ? 16 : 8);
      const sign = conversion === "d" ? (value < 0 ? "-" : flags.includes("+") ? "+" : "") : "";
      const zeros = flags.includes("0") && width !== undefined && !flags.includes("-") ? Math.max(0, Number(width) - sign.length - body.length) : 0;
      body = sign + "0".repeat(zeros) + body;
    }
    const size = width === undefined ? 0 : Number(width);
    if (flags.includes("-")) return body.padEnd(size);
    return body.padStart(size);
  });
}
