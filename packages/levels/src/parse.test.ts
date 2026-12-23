import { readFileSync } from "node:fs";
import { levelFiles } from "./files.js";
import { Settings } from "typebox/system";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { parseLevel, type LevelIssue } from "./parse.js";

const exampleText = readFileSync(
  new URL("../../../levels/examples/04-join-terrain.yaml", import.meta.url),
  "utf8",
);

/** The example level, modified by `edit`, back to YAML text. */
function variant(edit: (level: Record<string, any>) => void): string {
  const level = parse(exampleText) as Record<string, any>;
  edit(level);
  return stringify(level);
}

function issues(text: string): LevelIssue[] {
  const result = parseLevel(text);
  if (result.ok) throw new Error("expected the level to be rejected");
  return result.issues;
}

describe("practice", () => {
  const withPractice = (options: Record<string, unknown> = {}) => variant(l => {
    const rule = { practice: { id: l["id"], fr: "Objectif", en: "Goal" } };
    l["checks"] = [{ view: { lines: ["a"] } }, rule];
    Object.assign(l, options);
  });
  it("binds a single criterion to its own browser lesson and an observable result", () => {
    expect(parseLevel(withPractice()).ok).toBe(true);
    expect(issues(withPractice({ mode: "local" })).map(i => i.path)).toContain("/checks/1/practice");
    expect(issues(withPractice({ id: "another" }))[0]?.path).toBe("/checks/1/practice/id");
    const rule = parse(withPractice()).checks[1];
    expect(issues(withPractice({ checks: [rule] }))[0]?.path).toBe("/checks/0/practice");
    expect(issues(withPractice({ checks: [{ stdout: { lines: ["a"] } }, rule, rule] }))[0]?.path).toBe("/checks/2/practice");
  });
});

describe("launch_view", () => {
  it("only accepts new tile IDs with a matching zone in a replay", () => {
    const replay = (tile: string, zone: string) => variant(l => {
      const extra_tile = { tile, zone, terrain: "sand", pollutants: { oil: 3 } };
      l["checks"] = [{ launch_view: { extra_tile, lines: ["extra"] } }];
    });
    expect(parseLevel(replay("C07", "C")).ok).toBe(true);
    expect(issues(replay("A01", "A"))[0]?.path).toBe("/checks/0/launch_view/extra_tile/tile");
    expect(issues(replay("C07", "A"))[0]?.path).toBe("/checks/0/launch_view/extra_tile/zone");
    expect(parseLevel(replay("../C07", "C")).ok).toBe(false);
  });

  it("accepts defaults and independent launch options", () => {
    const text = variant((l) => {
      l["checks"] = [
        { launch_view: { lines: ["A"] } },
        { launch_view: { launch: { params: { x: 2 } }, lines: ["A", "B"], unordered: true } },
      ];
    });
    expect(parseLevel(text).ok).toBe(true);
  });

  it("rejects local mode, a profile without config and empty expectations", () => {
    const local = variant((l) => {
      l["mode"] = "local";
      l["tests"] = { "test.nf.test": "test" };
      l["checks"] = [{ launch_view: { lines: ["A"] } }];
    });
    expect(issues(local).map((i) => i.path)).toContain("/checks/0/launch_view");
    const profile = variant((l) => {
      l["checks"] = [{ launch_view: { launch: { profile: ["fast"] }, lines: ["A"] } }];
    });
    expect(issues(profile).map((i) => i.path)).toContain("/checks/0/launch_view/launch/profile");
    expect(parseLevel(variant((l) => { l["checks"] = [{ launch_view: { lines: [] } }]; })).ok).toBe(false);
  });
});

describe("parseLevel", () => {
  it("accepts the example level", () => {
    const result = parseLevel(exampleText);
    expect(result.ok ? [] : result.issues).toEqual([]);
    if (!result.ok) return;
    expect(result.level.id).toBe("sort-join-terrain");
    expect(result.level.map.tiles.map((t) => t.tile)).toEqual(["A01", "A02", "B01"]);
    expect(result.level.checks[0]).toEqual({
      view: {
        unordered: true,
        lines: [
          "[A01, sand, map/tiles/A01.json]",
          "[A02, clay, map/tiles/A02.json]",
          "[B01, sand, map/tiles/B01.json]",
        ],
      },
    });
  });

  it("reports YAML syntax errors with their position", () => {
    const [issue] = issues("id: a\nact: [1, 2\n");
    expect(issue?.line).toBe(3);
  });

  it("rejects duplicate keys", () => {
    const [issue] = issues("id: a\nid: b\n");
    expect(issue?.message).toMatch(/unique/i);
    expect(issue?.line).toBe(2);
  });

  it("reports a missing field at its parent", () => {
    const found = issues(variant((l) => delete l["goal"]));
    expect(found).toEqual([expect.objectContaining({ path: "", message: "missing field 'goal'", line: 1 })]);
  });

  it("points at the offending key, with line and column", () => {
    const text = exampleText.replace("terrain: clay, pollutants", "terrain: mud, pollutants");
    const found = issues(text);
    expect(found).toEqual([
      {
        path: "/map/tiles/1/terrain",
        message: "must be one of: sand, clay, rock, marsh, urban",
        line: 27,
        column: 29,
      },
    ]);
  });

  it("rejects pollutants outside the glossary", () => {
    const found = issues(variant((l) => (l["map"].tiles[0].pollutants = { tar: 3 })));
    expect(found).toEqual([expect.objectContaining({ path: "/map/tiles/0/pollutants/tar", message: "unknown field 'tar'" })]);
  });

  it("requires integer concentrations (stations compute with integers, ADR 0011)", () => {
    const found = issues(variant((l) => (l["map"].tiles[0].pollutants = { oil: 4.5 })));
    expect(found).toEqual([expect.objectContaining({ path: "/map/tiles/0/pollutants/oil" })]);
  });

  it("requires nf-test files for local levels only, at safe paths given once", () => {
    const messages = (edit: (l: Record<string, any>) => void) => issues(variant(edit)).map((i) => [i.path, i.message]);
    expect(messages((l) => (l["mode"] = "local"))).toEqual([["/tests", "a local level needs nf-test files in 'tests' (docs/07-format-niveau.md)"]]);
    expect(messages((l) => (l["tests"] = { "tests/main.nf.test": "x" }))).toEqual([
      ["/tests", "'tests' is for local levels only: a browser level is checked by its 'checks'"],
    ]);
    expect(
      messages((l) => {
        l["mode"] = "local";
        l["tests"] = { "../t.nf.test": "x", "main.nf": "x", "map/terrain.csv": "x" };
      }),
    ).toEqual([
      ["/tests/..~1t.nf.test", "'../t.nf.test' must be a relative path inside the level, without '..'"],
      ["/tests/main.nf", "'main.nf' is already a file of the level: give it only once"],
      ["/tests/map~1terrain.csv", "'map/terrain.csv' is already a file of the level: give it only once"],
    ]);
  });

  it("requires a safe basename and a positive task count for browser task links", () => {
    const link = { from: "FIRST", output: "result.json", to: "SECOND", count: 2 };
    const text = (task_link: typeof link, local = false) => variant((l) => {
      l["checks"] = [{ task_link }];
      if (local) Object.assign(l, { mode: "local", tests: { "tests/main.nf.test": "x" } });
    });
    expect(parseLevel(text(link)).ok).toBe(true);
    expect(parseLevel(text({ ...link, output: "../result.json" })).ok).toBe(false);
    expect(parseLevel(text({ ...link, count: 0 })).ok).toBe(false);
    expect(issues(text(link, true))[0]?.path).toBe("/checks/0/task_link");
  });

  it("accepts environment.station on local levels only (ADR 0013)", () => {
    const local = (station: unknown) =>
      parseLevel(variant((l) => Object.assign(l, { mode: "local", tests: { "tests/main.nf.test": "x" }, environment: { station } })));
    expect(local("container").ok).toBe(true);
    expect(local("bin").ok).toBe(true);
    expect(local("apptainer").ok).toBe(false);
    const browser = issues(variant((l) => (l["environment"] = { station: "container" })));
    expect(browser.map((i) => [i.path, i.message])).toEqual([
      ["/environment", "'environment' is for local levels only: the browser simulates the stations"],
    ]);
  });

  it("accepts catches_fault on local levels whose stations are in bin/ (ADR 0014)", () => {
    const local = (edit: (l: Record<string, any>) => void) =>
      variant((l) => {
        Object.assign(l, { mode: "local", tests: { "tests/main.nf.test": "x" } });
        l["checks"].push({ catches_fault: "separator" });
        edit(l);
      });
    expect(parseLevel(local(() => {})).ok).toBe(true);
    expect(issues(local((l) => (l["checks"].at(-1).catches_fault = "mixer"))).map((i) => i.path)).toEqual(["/checks/2/catches_fault"]);
    expect(issues(local((l) => (l["environment"] = { station: "container" }))).map((i) => [i.path, i.message])).toEqual([
      ["/checks/2/catches_fault", "'catches_fault' needs the stations of bin/: fault injection is restricted to local commands (ADR 0014)"],
    ]);
    const browser = issues(variant((l) => l["checks"].push({ catches_fault: "separator" })));
    expect(browser.map((i) => i.message)).toEqual(["'catches_fault' is for local levels only: it reruns the nf-test tests with a faulty station"]);
  });

  it("reads an optional debrief in both languages (ADR 0031)", () => {
    const without = parseLevel(exampleText);
    expect(without.ok && without.level.debrief).toBe(undefined);
    const debrief = { fr: "La zone B est propre. Sauf une trace blanche.", en: "Zone B is clean. Except for a white trace." };
    const result = parseLevel(variant((l) => { l.debrief = debrief; }));
    expect(result.ok ? result.level.debrief : result.issues).toEqual(debrief);
    expect(issues(variant((l) => { l.debrief = { fr: "Seulement en français." }; })).map((i) => i.path)).toEqual(["/debrief"]);
    expect(issues(variant((l) => { l.debrief = { fr: "", en: "Empty French." }; })).map((i) => i.path)).toEqual(["/debrief/fr"]);
  });

  it("requires exactly three hints", () => {
    const found = issues(variant((l) => l["hints"].pop()));
    expect(found).toEqual([expect.objectContaining({ path: "/hints", message: "must not have fewer than 3 items" })]);
  });

  it("explains reserved fields instead of calling them unknown", () => {
    const found = issues(variant((l) => (l["stations"] = ["sieve"])));
    expect(found).toEqual([expect.objectContaining({ path: "/stations", message: expect.stringMatching(/reserved/) })]);
  });

  it("accepts a simulated queue and editable profile in each code variant", () => {
    const world = { model: "slurm", cpus: 4, memory: "8 GB" };
    const source = (executor: string) => ({
      "main.nf": "workflow {}",
      "nextflow.config": `profiles { cluster { process.executor = '${executor}' } }`,
    });
    const text = (change: (l: Record<string, any>) => void) => variant(l => {
      Object.assign(l, { infrastructure: world, launch: { profile: ["cluster"] },
        starter: source("local"), solution: source("slurm") });
      change(l);
    });
    const parsed = parseLevel(text(() => {}));
    if (!parsed.ok) throw Error(JSON.stringify(parsed.issues));
    expect(parsed.level.infrastructure).toEqual(world);
    const window = { queue_window: { max_in_flight: 3, completed: 6, deadline_ms: 2000 } };
    expect(parseLevel(text(l => l["checks"] = [window])).ok).toBe(true);
    for (const max_cpu_ms of [1, Number.MAX_SAFE_INTEGER, 0, -1, 0.5, Number.MAX_SAFE_INTEGER + 1, "1000"]) {
      const checks = [{ queue_window: { ...window.queue_window, max_cpu_ms } }];
      expect(parseLevel(text(l => l["checks"] = checks)).ok).toBe(max_cpu_ms === 1 || max_cpu_ms === Number.MAX_SAFE_INTEGER);
    }
    for (const change of ["profile", "model", "limit"]) {
      expect(parseLevel(text(l => {
        l["checks"] = [structuredClone(window)];
        if (change === "profile") delete l["launch"];
        if (change === "model") l["infrastructure"] = { ...world, model: "local" };
        if (change === "limit") l["checks"][0].queue_window.max_in_flight = 0;
      })).ok).toBe(false);
    }
    for (const variant of ["starter", "solution"] as const) {
      expect(levelFiles(parsed.level, variant).get("nextflow.config"))
        .toEqual(source(variant === "solution" ? "slurm" : "local")["nextflow.config"]);
      expect(issues(text(l => delete l[variant]["nextflow.config"]))[0]?.path).toBe("/launch/profile");
    }
    expect(issues(text(l => l["config"] = "process.executor = 'local'"))[0]?.path).toBe("/starter/nextflow.config");
    expect(issues(text(l => l["infrastructure"].memory = "8192 TB"))[0]?.path).toBe("/infrastructure/memory");
    expect(issues(text(l => l["infrastructure"].cpus = 0))[0]?.path).toBe("/infrastructure/cpus");
  });

  it("reads the local infrastructure of a browser level and checks it", () => {
    const withWorld = (world: unknown) => variant((l) => (l["infrastructure"] = world));
    const ok = parseLevel(withWorld({ model: "local", cpus: 4, memory: "8 GB" }));
    expect(ok.ok && ok.level.infrastructure).toEqual({ model: "local", cpus: 4, memory: "8 GB" });
    expect(issues(withWorld({ model: "local", cpus: 0, memory: "8 GB" }))[0]!.path).toBe("/infrastructure/cpus");
    expect(issues(withWorld({ model: "local", cpus: 4, memory: "lots" }))[0]!.path).toBe("/infrastructure/memory");
    expect(issues(withWorld({ model: "local", cpus: 4 }))[0]!.message).toMatch(/memory/);
    expect(issues(withWorld({ model: "cloud" }))).toEqual([expect.objectContaining({ path: "/infrastructure/model", message: expect.stringMatching(/reserved.*only 'local'/) })]);
    expect(issues(variant((l) => (l["executor"] = "slurm")))[0]!.message).toMatch(/Unknown|additional/i);
  });

  const workstation = (memory: unknown, cpus = 4) =>
    variant((l) => (l["infrastructure"] = { model: "local", cpus, memory }));

  it.each([
    ["KB", 8_796_093_022_207],
    ["MB", 8_589_934_591],
    ["GB", 8_388_607],
    ["TB", 8_191],
  ] as const)("checks the last safe whole %s at the YAML key", (unit, max) => {
    expect(parseLevel(workstation(`${max}${unit}`)).ok).toBe(true);
    const text = workstation(`${max + 1} ${unit}`);
    const line = text.split("\n").findIndex((s) => s.startsWith("  memory:")) + 1;
    expect(issues(text)).toEqual([{
      path: "/infrastructure/memory",
      line,
      column: 3,
      message: expect.stringContaining(`${max} ${unit}`),
    }]);
  });

  it.each(["lots", "0 GB", "1.5 GB", "-1 KB", "8 PB", "8 gb", 42])("explains invalid memory %s", (memory) => {
    expect(issues(workstation(memory))).toEqual([
      expect.objectContaining({ path: "/infrastructure/memory", message: expect.stringContaining("8 GB") }),
    ]);
  });

  it("reports both invalid capacities together", () => {
    expect(issues(workstation("lots", 0)).map((i) => i.path).sort()).toEqual(["/infrastructure/cpus", "/infrastructure/memory"]);
  });

  it("rejects a memory size with thousands of digits", () => {
    expect(issues(workstation("9".repeat(10_000) + "TB"))[0]?.message).toContain("8191 TB");
  });

  it("keeps the CPU and minimum memory bounds", () => {
    for (const cpus of [1, 1024]) expect(parseLevel(workstation("1 KB", cpus)).ok).toBe(true);
    for (const cpus of [0, 1.5, 1025]) expect(issues(workstation("1 KB", cpus))[0]?.path).toBe("/infrastructure/cpus");
  });

  it("keeps the infrastructure for browser levels", () => {
    const local = variant((l) => {
      l["mode"] = "local";
      l["infrastructure"] = { model: "local", cpus: 2, memory: "1 GB" };
    });
    expect(issues(local).some((i) => i.path === "/infrastructure" && /browser levels only/.test(i.message))).toBe(true);
  });

  it("reads the launch of a browser level, and checks it", () => {
    const withLaunch = (launch: unknown) => variant((l) => {
      l["config"] = "profiles { fast { params.x = 1 } }\n";
      l["launch"] = launch;
    });
    const ok = parseLevel(withLaunch({ profile: ["fast"], params: { threshold: 5, label: "a", flag: true } }));
    expect(ok.ok ? [] : ok.issues).toEqual([]);
    expect(issues(withLaunch({})).map((i) => i.path)).toEqual(["/launch"]);
    expect(issues(withLaunch({ profile: ["a b"] })).map((i) => i.path)).toEqual(["/launch/profile/0"]);
    expect(issues(withLaunch({ profile: ["fast", "fast"] })).map((i) => i.path)).toEqual(["/launch/profile"]);
    expect(issues(withLaunch({ params: { "1x": 1 } })).length).toBeGreaterThan(0);
    expect(issues(withLaunch({ params: { a: [1] } })).length).toBeGreaterThan(0);
    expect(issues(withLaunch({ other: 1 })).length).toBeGreaterThan(0);
    const withoutConfig = issues(variant((l) => (l["launch"] = { profile: ["fast"] })));
    expect(withoutConfig).toEqual([expect.objectContaining({ path: "/launch/profile", message: expect.stringMatching(/needs a 'config'/) })]);
  });

  it("refuses a launch on a local level", () => {
    const localText = readFileSync(new URL("../../../levels/act-06-in-the-field/04-a-profile-for-solvents.yaml", import.meta.url), "utf8");
    const level = parse(localText) as Record<string, any>;
    level["launch"] = { profile: ["solvents"] };
    const result = parseLevel(stringify(level));
    expect(result.ok ? [] : result.issues.map((i) => i.path)).toEqual(["/launch"]);
  });

  it("explains reserved check types", () => {
    const found = issues(variant((l) => l["checks"].push({ published: { path: "results/A01.json" } })));
    expect(found).toEqual([expect.objectContaining({ path: "/checks/2/published", message: expect.stringMatching(/reserved/) })]);
  });

  it("reports the error inside the check type that matches, not every union branch", () => {
    const found = issues(variant((l) => (l["checks"][0].view.lines = "not a list")));
    expect(found).toEqual([expect.objectContaining({ path: "/checks/0/view/lines", message: "must be array" })]);
  });

  it("gives one summary for an unknown check type", () => {
    const found = issues(variant((l) => l["checks"].push({ prints: "hello" })));
    expect(found).toEqual([expect.objectContaining({ path: "/checks/2", message: expect.stringMatching(/allowed form/) })]);
  });

  it("rejects duplicate tiles and zones that do not match the tile", () => {
    const found = issues(
      variant((l) => {
        l["map"].tiles[2].tile = "A01";
        l["map"].tiles[1].zone = "B";
      }),
    );
    expect(found.map((i) => [i.path, i.message])).toEqual([
      ["/map/tiles/1/zone", "zone 'B' does not match tile 'A02' (expected 'A')"],
      ["/map/tiles/2/tile", "duplicate tile 'A01' (first at map.tiles[0])"],
      ["/map/tiles/2/zone", "zone 'B' does not match tile 'A01' (expected 'A')"],
    ]);
  });

  it("rejects file paths that escape the launch directory or clash with generated files", () => {
    const found = issues(
      variant((l) => {
        l["files"]["../secret.csv"] = "x";
        l["files"]["map/tiles/Z99.json"] = "{}";
        l["files"]["main.nf"] = "workflow {}";
      }),
    );
    expect(found.map((i) => i.path)).toEqual(["/files/..~1secret.csv", "/files/map~1tiles~1Z99.json", "/files/main.nf"]);
  });

  it("leaves TypeBox's global maxErrors setting as it found it", () => {
    const before = Settings.Get().maxErrors;
    issues(variant((l) => l["checks"].push({ prints: "hello" })));
    expect(Settings.Get().maxErrors).toBe(before);
  });

  it("accepts a multi-file starter and solution", () => {
    const result = parseLevel(
      variant((l) => {
        l["starter"] = { "main.nf": l["starter"], "modules/view.nf": "// module\n" };
        l["solution"] = { "main.nf": l["solution"], "modules/view.nf": "// module\n" };
      }),
    );
    expect(result.ok ? [] : result.issues).toEqual([]);
  });
});
