/**
 * `java.util.HashSet` and `LinkedHashSet`, the two sets Nextflow scripts meet
 * (`toSet()` gives the first, `as Set` and most set operations the second).
 * A HashSet prints in the order of its table, so its table is emulated: the
 * same hash, bucket index, resizing and chain order as the JDK's `HashMap`.
 * What this emulation does not cover (hash codes of decimals, lists and maps,
 * and tree bins) is refused. Every behaviour here is checked against the pinned
 * Nextflow in conformance/cases/sets.
 */
import { UnsupportedFeature } from "./errors.js";
import { Decimal, RuntimeObject, equals, typeName, type Value } from "./values.js";

type Element = null | string | number | boolean;

function elementOf(value: Value): Element {
  if (value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean") return value;
  throw new UnsupportedFeature(
    value instanceof Decimal
      ? "A decimal in a set: its print order depends on Java hashing, which the simulator does not reproduce"
      : `A ${typeName(value)} in a set: its print order depends on Java hashing, which the simulator does not reproduce`,
  );
}

/** `Object.hashCode` of the elements the emulation knows. */
function hashCode(value: Element): number {
  if (value === null) return 0;
  if (typeof value === "number") return value | 0;
  if (typeof value === "boolean") return value ? 1231 : 1237;
  let h = 0;
  for (let i = 0; i < value.length; i++) h = (Math.imul(31, h) + value.charCodeAt(i)) | 0;
  return h;
}

const same = (a: Element, b: Element): boolean => a === b;

function tableSizeFor(capacity: number): number {
  let n = 1;
  while (n < capacity) n *= 2;
  return n;
}

/** The table of a `java.util.HashMap` used as a set: buckets of chains, in insertion order within a bucket. */
class HashTable {
  private table: Element[][] | null = null;
  private threshold: number;
  size = 0;

  constructor(initialCapacity?: number) {
    this.threshold = initialCapacity === undefined ? 0 : tableSizeFor(initialCapacity);
  }

  private resize(): void {
    const old = this.table;
    const oldCap = old === null ? 0 : old.length;
    let newCap: number;
    let newThr: number;
    if (oldCap > 0) {
      newCap = oldCap * 2;
      newThr = oldCap >= 16 ? this.threshold * 2 : Math.floor(newCap * 0.75);
    } else if (this.threshold > 0) {
      newCap = this.threshold;
      newThr = Math.floor(newCap * 0.75);
    } else {
      newCap = 16;
      newThr = 12;
    }
    this.threshold = newThr;
    const table: Element[][] = Array.from({ length: newCap }, () => []);
    for (const bucket of old ?? []) for (const item of bucket) table[spread(hashCode(item)) & (newCap - 1)]!.push(item);
    this.table = table;
  }

  add(value: Element): boolean {
    if (this.table === null) this.resize();
    const table = this.table!;
    const bucket = table[spread(hashCode(value)) & (table.length - 1)]!;
    if (bucket.some((item) => same(item, value))) return false;
    bucket.push(value);
    if (bucket.length >= 9) {
      // A chain this long becomes a tree in a table of 64 or more, which changes the order; below that the table doubles.
      if (table.length >= 64) throw new UnsupportedFeature("A set whose elements collide in the same bucket: the simulator does not reproduce the tree bins of Java");
      this.resize();
    }
    if (++this.size > this.threshold) this.resize();
    return true;
  }

  values(): Element[] {
    return (this.table ?? []).flat();
  }
}

function spread(hash: number): number {
  return hash ^ (hash >>> 16);
}

/** A set: hashed (`HashSet`, the order of its table) or linked (`LinkedHashSet`, the order of insertion). */
export class NfSet extends RuntimeObject {
  private constructor(
    readonly linked: boolean,
    private readonly order: Element[],
    private table: HashTable | null,
  ) {
    super();
  }

  /** `toSet()`: a HashSet filled by `add`, one element after the other. */
  static hashed(items: readonly Value[], capacity?: number): NfSet {
    const set = new NfSet(false, [], new HashTable(capacity));
    for (const item of items) set.add(item);
    return set;
  }

  /** `as Set` and what most operations return: a LinkedHashSet. */
  static linkedFrom(items: readonly Value[]): NfSet {
    const set = new NfSet(true, [], null);
    for (const item of items) set.add(item);
    return set;
  }

  add(value: Value): boolean {
    const element = elementOf(value);
    if (this.table !== null) return this.table.add(element);
    if (this.order.some((item) => same(item, element))) return false;
    this.order.push(element);
    return true;
  }

  get items(): Element[] {
    return this.table !== null ? this.table.values() : [...this.order];
  }

  get size(): number {
    return this.items.length;
  }

  has(value: Value): boolean {
    if (value !== null && typeof value === "object") return false;
    return this.items.some((item) => same(item, value as Element));
  }

  describe(): string {
    return "Set";
  }

  override text(): string {
    return `[${this.items.map((item) => (item === null ? "null" : String(item))).join(", ")}]`;
  }

  override isFalsy(): boolean {
    return this.size === 0;
  }

  override equalTo(other: Value): boolean {
    return other instanceof NfSet && this.size === other.size && this.items.every((item) => other.has(item));
  }
}

/** `Set + Iterable` and `Set + value`: a HashSet stays a HashSet (sized for both operands), a LinkedHashSet stays linked. */
export function setPlus(set: NfSet, other: Value): NfSet {
  const extra = Array.isArray(other) ? other : other instanceof NfSet ? other.items : [other];
  if (set.linked) return NfSet.linkedFrom([...set.items, ...extra]);
  return NfSet.hashed([...set.items, ...extra], set.size + extra.length);
}

/** `Set - Iterable` and `Set - value`: a LinkedHashSet in the order of the left operand. */
export function setMinus(set: NfSet, other: Value): NfSet {
  const out = Array.isArray(other) ? other : other instanceof NfSet ? other.items : [other];
  return NfSet.linkedFrom(set.items.filter((item) => !out.some((o) => equals(item, o))));
}

/** `intersect`: a LinkedHashSet in the order of the left operand. */
export function setIntersect(set: NfSet, other: Value): NfSet {
  const keep = Array.isArray(other) ? other : other instanceof NfSet ? other.items : null;
  if (keep === null) throw new UnsupportedFeature("`intersect` with an argument that is not a list or a set");
  return NfSet.linkedFrom(set.items.filter((item) => keep.some((o) => equals(item, o))));
}
