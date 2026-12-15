/**
 * The Java exceptions a `catch` can name. The simulator knows the class of
 * the errors it raises (conformance case try-catch); a `catch` that depends
 * on a class it does not know is refused rather than guessed.
 */
import { ScriptError, UnsupportedFeature } from "./errors.js";
import type { Position } from "../ast/nodes.js";

const PARENT: Record<string, string | null> = {
  "java.lang.Throwable": null,
  "java.lang.Exception": "java.lang.Throwable",
  "java.lang.Error": "java.lang.Throwable",
  "java.lang.AssertionError": "java.lang.Error",
  "java.lang.RuntimeException": "java.lang.Exception",
  "java.lang.IllegalArgumentException": "java.lang.RuntimeException",
  "java.lang.NumberFormatException": "java.lang.IllegalArgumentException",
  "java.lang.ArithmeticException": "java.lang.RuntimeException",
  "java.lang.NullPointerException": "java.lang.RuntimeException",
  "java.lang.IndexOutOfBoundsException": "java.lang.RuntimeException",
  "java.lang.ArrayIndexOutOfBoundsException": "java.lang.IndexOutOfBoundsException",
  "java.lang.StringIndexOutOfBoundsException": "java.lang.IndexOutOfBoundsException",
  "java.io.IOException": "java.lang.Exception",
  "java.io.FileNotFoundException": "java.io.IOException",
};

function isSubclass(cls: string, ancestor: string): boolean {
  for (let c: string | null | undefined = cls; c !== null && c !== undefined; c = PARENT[c]) if (c === ancestor) return true;
  return false;
}

function resolve(name: string): string | null {
  if (name in PARENT) return name;
  const found = Object.keys(PARENT).filter((full) => full.slice(full.lastIndexOf(".") + 1) === name);
  return found.length === 1 ? found[0]! : null;
}

/** Whether `catch (e: type)` takes an error of the class `exception` (null when the simulator does not know it). */
export function catches(type: string | null, exception: string | null, at: Position): boolean {
  const target = type === null ? "java.lang.Exception" : resolve(type);
  if (target === null) throw new UnsupportedFeature(`\`catch\` of the type \`${type}\` (the simulator knows Exception, RuntimeException, IllegalArgumentException, NumberFormatException, ArithmeticException, NullPointerException, IndexOutOfBoundsException and IOException; \`catch (e)\` takes them all)`, at);
  if (exception === null) {
    // An error of an unknown class is taken by `catch (e)`, `Exception` and `Throwable`, and only by them.
    if (target === "java.lang.Exception" || target === "java.lang.Throwable") return true;
    throw new UnsupportedFeature(`\`catch\` of the type \`${type}\` for an error whose class the simulator does not know (\`catch (e)\` takes it)`, at);
  }
  return isSubclass(exception, target);
}

/** A failed `assert`: a Java Error, which `catch (e)` does not take. */
export class AssertionFailed extends ScriptError {}

/** The Java class of the error the real Nextflow raises for a message of the simulator; null when it is not known. */
export function exceptionOf(error: ScriptError): string | null {
  if (error instanceof AssertionFailed) return "java.lang.AssertionError";
  const m = error.message;
  if (m.startsWith("For input string:")) return "java.lang.NumberFormatException";
  if (m === "Division by zero" || m === "/ by zero") return "java.lang.ArithmeticException";
  if (/^Cannot (invoke method|get property) .* on null object$/.test(m)) return "java.lang.NullPointerException";
  if (/^Range \[-?\d+, -?\d+\) out of bounds for length \d+$/.test(m) || m.startsWith("String index out of range:")) return "java.lang.StringIndexOutOfBoundsException";
  if (m.startsWith("Negative array index")) return "java.lang.ArrayIndexOutOfBoundsException";
  if (m.startsWith("multiply() should be called")) return "java.lang.IllegalArgumentException";
  return null;
}
