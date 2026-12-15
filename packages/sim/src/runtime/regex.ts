/**
 * Regular-expression values: the `~/re/` pattern and the matcher of `=~`
 * (conformance case regex-basics). The syntax goes through the translator
 * of `string-methods.ts`, which refuses what Java and JavaScript read
 * differently.
 */
import { regex } from "./string-methods.js";
import { RuntimeObject, type Value } from "./values.js";

/** `~/re/` or `~"re"`: java.util.regex.Pattern, printed as its source. */
export class Pattern extends RuntimeObject {
  constructor(readonly source: string) {
    super();
  }
  describe(): string {
    return "Pattern";
  }
  override text(): string {
    return this.source;
  }
}

/** Whole-text match, `text ==~ re`, `pattern.matcher(text).matches()`. */
export function fullMatch(text: string, pattern: string, name: string): boolean {
  const re = regex(pattern, text, name);
  return new RegExp(`^(?:${re.source})$`).test(text);
}

/** `text =~ re`: a matcher. Truthy when `find()` succeeds, like Groovy's `asBoolean`. */
export class Matcher extends RuntimeObject {
  private readonly re: RegExp;
  private last = "";
  private done = false;

  constructor(
    readonly pattern: string,
    readonly subject: string,
  ) {
    super();
    this.re = regex(pattern, subject, "=~");
  }

  describe(): string {
    return "Matcher";
  }

  override text(): string {
    return `java.util.regex.Matcher[pattern=${this.pattern} region=0,${this.subject.length} lastmatch=${this.last}]`;
  }

  override isFalsy(): boolean {
    return !this.find();
  }

  /** The next match; false once the text is used up. */
  find(): boolean {
    if (this.done) return false;
    const match = this.re.exec(this.subject);
    if (match === null) {
      this.done = true;
      return false;
    }
    if (match[0] === "") this.re.lastIndex++;
    this.last = match[0];
    return true;
  }

  matches(): boolean {
    return fullMatch(this.subject, this.pattern, "matches");
  }

  get groupCount(): number {
    return new RegExp(`${this.re.source}|`).exec("")!.length - 1;
  }

  /** Every match: a string when the pattern has no group, else the list `[whole, group1, ...]`. */
  all(): Value[] {
    const re = new RegExp(this.re.source, "g");
    const found: Value[] = [];
    for (const m of this.subject.matchAll(re)) {
      found.push(this.groupCount === 0 ? m[0] : Array.from({ length: this.groupCount + 1 }, (_, i) => m[i] ?? null));
    }
    return found;
  }
}
