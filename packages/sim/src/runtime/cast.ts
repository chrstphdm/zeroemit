/** `value as Type`, for the conversions the Nextflow reference documents and the real Nextflow was checked on (conformance case as-cast). */
import type { Position, TypeRef } from "../ast/nodes.js";
import { ScriptError, UnsupportedFeature } from "./errors.js";
import { NfSet } from "./sets.js";
import { MemoryUnit, parseMemory } from "./memory.js";
import { Duration, parseDuration } from "./duration.js";
import { Range, format, integer, isMap, truth, typeName, type Value } from "./values.js";

export function castValue(value: Value, type: TypeRef, at: Position): Value {
  const name = type.name.replace(/^java\.(lang|util)\./, "");
  if (type.args.length > 0) throw new UnsupportedFeature(`\`as ${type.name}\` with type arguments`, at);
  switch (name) {
    case "Integer":
      if (value === null || typeof value === "number") return value;
      if (typeof value === "string" && !/^\s|\s$/.test(value)) {
        const n = /^[+-]?[0-9]+$/.test(value) ? Number(value) : NaN;
        if (Number.isNaN(n) || n < -2147483648 || n > 2147483647) {
          throw new ScriptError(`For input string: "${value}"`, at);
        }
        return integer(n);
      }
      break;
    case "String":
      if (value === null || typeof value === "string") return value;
      if (value instanceof Duration || value instanceof MemoryUnit) return value.text();
      if (typeof value === "number" || typeof value === "boolean" || (Array.isArray(value) && !(value instanceof Range)) || isMap(value)) return format(value);
      break;
    case "Boolean":
      if (value === null) return null;
      return truth(value);
    case "List":
      if (Array.isArray(value)) return value;
      if (typeof value === "string") return value.split("");
      if (value instanceof NfSet) return value.items;
      break;
    case "Set":
      if (value instanceof NfSet) return value;
      if (Array.isArray(value) && !(value instanceof Range)) return NfSet.linkedFrom(value);
      break;
    case "Duration":
      if (value === null || value instanceof Duration) return value;
      if (typeof value === "string") return parseDuration(value, at);
      if (typeof value === "number" && value >= 0) return new Duration(value);
      break;
    case "MemoryUnit":
      if (value === null || value instanceof MemoryUnit) return value;
      if (typeof value === "string") return parseMemory(value, at);
      if (typeof value === "number" && value >= 0) return new MemoryUnit(value);
      break;
    case "Map":
      if (isMap(value)) return value;
      break;
    default:
      throw new UnsupportedFeature(`\`as ${type.name}\` (the simulator converts to Integer, String, Boolean, List, Set, Duration, MemoryUnit and Map)`, at);
  }
  throw new UnsupportedFeature(`\`as ${type.name}\` on a ${typeName(value)}`, at);
}
