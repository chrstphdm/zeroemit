<script lang="ts">
  import { HINT_PENALTIES, parseProgress, type Lang } from "@zeroemit/levels";
  import { onMount, tick, untrack } from "svelte";
  import { lessonTopic } from "./lib/lesson-docs.js";
  import LessonFile from "./components/LessonFile.svelte";
  import { lessonFiles } from "./lib/lesson-files.js";
  import { projectFieldRun } from "./lib/field-run.js";
  import Jetty from "./components/Jetty.svelte";
  import dispatched from "./art/dispatched.png";
  import { music } from "./lib/music.svelte.js";
  import Departure from "./components/Departure.svelte";
  import Welcome from "./components/Welcome.svelte";
  import { briefingArt } from "./lib/prologue.js";
  import ActStory from "./components/ActStory.svelte";
  import Workspace, { type Pane } from "./components/Workspace.svelte";
  import Checks from "./components/Checks.svelte";
  import TaskDiagnostics from "./components/TaskDiagnostics.svelte";
  import Console from "./components/Console.svelte";
  import Expected from "./components/Expected.svelte";
  import { projectCompostStock } from "./lib/compost-stock.js";
  import { projectTreatmentChain } from "./lib/treatment-chain.js";
  import { projectTreatedTiles, projectResidueStock } from "./lib/treated-tiles.js";
  import RcBiomeView from "./components/RcBiomeView.svelte";
  import DepartureBand from "./components/DepartureBand.svelte";
  import EditorNavigation from "./components/EditorNavigation.svelte";
  import Editor from "./components/Editor.svelte";
  import Flow from "./components/Flow.svelte";
  import Icon from "./components/Icon.svelte";
  import ImportDialog, { type ImportCheck } from "./components/ImportDialog.svelte";
  import Campaign from "./components/Campaign.svelte";
  import Nav from "./components/Nav.svelte";
  import Patterns from "./components/Patterns.svelte";
  import Rich from "./components/Rich.svelte";
  import { tilesNamed, type CheckResult } from "./lib/checks.js";
  import { levelsCertified, routeNote, t } from "./lib/i18n.js";
  import { consoleTimeline } from "./lib/console-replay.js";
  import { seedMatters } from "./lib/flow.js";
  import { ACT_SCREENS, LEVELS, PACK_ID, campaignCount, resumeInvestigation, levelsOfAct, type GameLevel } from "./lib/levels.js";
  import { registerOffline } from "./lib/offline.js";
  import { progress } from "./lib/progress.svelte.js";
  import { SimClient, type RunOutcome } from "./lib/sim-client.js";
  import type { Diagnostic, Trace } from "@zeroemit/sim";

  import { program } from "./lib/level-source.js";
  import Comparison from "./components/Comparison.svelte";

  const sim = new SimClient();

  const MAC = /Mac|iPhone|iPad/.test(navigator.platform);

  const lang = $derived<Lang>(progress.value.lang);

  function isDone(key: string): boolean {
    return progress.level(key).done;
  }

  /** The first level of an act is open; each next one opens once the previous is certified. */
  function isOpen(key: string): boolean {
    const found = LEVELS.find((l) => l.key === key);
    if (found === undefined) return false;
    if (found.example) return true;
    const act = levelsOfAct(found.level.act);
    const i = act.findIndex((l) => l.key === key);
    return i === 0 || isDone(key) || isDone(act[i - 1]?.key ?? "");
  }

  function fromHash(): GameLevel | null {
    let id: string;
    try {
      id = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    } catch {
      return null;
    }
    const found = LEVELS.find((l) => l.level.id === id) ?? resumeInvestigation(id, isDone);
    return found !== undefined && isOpen(found.key) ? found : null;
  }

  function firstToPlay(): GameLevel {
    const playable = LEVELS.filter((l) => !l.example && isOpen(l.key));
    const found = playable.find((l) => !isDone(l.key)) ?? playable.at(-1) ?? LEVELS[0];
    if (found === undefined) throw new Error("no level embedded");
    return found;
  }

  // This device's last page is a navigation preference, separate from exported scores.
  const LAST_LEVEL = "zeroemit:last-level";
  function lastLevel(): GameLevel | undefined {
    try {
      const key = localStorage.getItem(LAST_LEVEL);
      if (!key?.startsWith(PACK_ID + "/")) return undefined;
      return LEVELS.find(l => l.key === key && !l.example && isOpen(l.key)) ??
        resumeInvestigation(key.slice(PACK_ID.length + 1), isDone);
    } catch {
      return undefined;
    }
  }

  const linked = fromHash();
  const previous = lastLevel();
  let welcome = $state(linked === null);
  let departing = $state(false);
  let returning = $state(previous !== undefined || Object.keys(progress.value.exercises).length > 0);
  let current = $state<GameLevel>(linked ?? previous ?? firstToPlay());

  function showWelcome(): void {
    progress.flush();
    returning = true;
    departing = false;
    welcome = true;
    history.replaceState(null, "", location.pathname + location.search);
  }

  function enterGame(): void {
    if (departing && firstInAct && screens) rememberOpening();
    departing = false;
    welcome = false;
    void tick().then(() => {
      const target = document.querySelector<HTMLElement>(".narrow .pill");
      if (target?.offsetWidth) target.focus();
      else document.querySelector<HTMLElement>(".screen .goal h1")?.focus({ preventScroll: true });
    });
  }

  function navigate(): void {
    mapOpen = false;
    const target = fromHash();
    if (target) {
      pick(target);
      if (welcome) enterGame();
    } else if (!location.hash) showWelcome();
  }
  const level = $derived(current.level);
  onMount(() => music.listen());
  $effect(() => {
    const act = welcome ? 1 : level.act;
    untrack(() => music.select(act));
  });
  const fieldArt = $derived(briefingArt(level.act, level.id));
  const mine = $derived(progress.level(current.key));
  const tileIds = $derived(new Set(level.map.tiles.map((tile) => tile.tile)));
  /** The level after this one, into the next act when this one ends it. */
  const next = $derived(LEVELS.slice(LEVELS.findIndex((l) => l.key === current.key) + 1).find((l) => !l.example) ?? null);

  let editor = $state<ReturnType<typeof Editor> | null>(null);
  const WRAP_KEY = "zeroemit:word-wrap";
  let wrap = $state(readWrap());
  let overflow = $state(false);
  const wrapShortcut = MAC ? "⌥Z" : "Alt+Z";

  // Option can turn Z into a symbol. On French Mac keyboards its physical code is KeyW.
  let optionZ = "KeyZ";
  onMount(() => {
    if (!MAC) return;
    const { keyboard } = navigator as Navigator & {
      keyboard?: { getLayoutMap?(): Promise<ReadonlyMap<string, string>> };
    };
    void keyboard?.getLayoutMap?.().then(layout => {
      for (const [code, key] of layout) {
        if (key.toLowerCase() === "z") optionZ = code;
      }
    }).catch(() => { /* Keep the fallback when the keyboard layout is unavailable. */ });
  });

  function readWrap(): boolean {
    try { return localStorage.getItem(WRAP_KEY) === "1"; }
    catch { return false; }
  }

  function toggleWrap(): void {
    wrap = !wrap;
    try { localStorage.setItem(WRAP_KEY, wrap ? "1" : "0"); }
    catch { /* The preference still works for this visit. */ }
  }

  /** Replaced whole, never changed in place: kept raw (a trace can be large). */
  let outcome = $state.raw<RunOutcome | null>(null);
  /** The code of the last run, and the code in the editor now. */
  let ranCode = $state<string | null>(null);
  let codeNow = $state("");
  let supplied = $state("");
  let suppliedLine = $state(0);
  let suppliedMatch = $state<{ from: number; to: number }>();
  const documents = $derived(Object.keys(current.files).filter(name => name === "main.nf" || name === "nextflow.config" || /^modules\/[^/]+\.nf$/.test(name)));
  const editorLabel = $derived(t(lang, current.editable === "main.nf" ? "editor" : "profileEditor"));
  /** The plan of the code in the editor, from a silent run after each clean lint. */
  let plan = $state.raw<{ code: string; trace: Trace } | null>(null);
  let planSeq = 0;
  /** Only the player expands the Flow band. Editing returns to the code. */
  let flowBig = $state(false);
  /** The console line `view` is printing in the Flow band. */
  let flash = $state<number | null>(null);
  let replayPosition = $state.raw<{ trace: Trace; step: number } | null>(null);
  /** Seed of the scheduler: 0 on arrival, changed by the player where it matters (Flow band). */
  let seed = $state(0);
  let results = $state<CheckResult[] | null>(null);
  const budgetResult = $derived(results?.find(item => item.kind === "treatment-budget"));
  let running = $state(false);
  let success = $state<{ score: number; replay: boolean } | null>(null);
  let lit = $state<ReadonlySet<string>>(new Set());
  let announce = $state("");
  const screens = $derived(current.example ? undefined : ACT_SCREENS.get(level.act));
  const firstInAct = $derived(levelsOfAct(level.act)[0]?.key === current.key);
  const lastInAct = $derived(next?.level.act !== level.act);
  // Story order and completion are independent: every act can be started directly.
  const unfinished = $derived(LEVELS.filter(l => !l.example && !isDone(l.key)));
  const resumeTarget = $derived(unfinished[0]);
  type Chapter = "opening" | "closing";
  const finalAct = $derived(LEVELS.findLast(l => !l.example)?.level.act === level.act);
  let chapter = $state<Chapter | null>(null);
  let pendingEnding = $state(false);
  let autoOpening = false;
  const opened = new Set<number>();
  const openingKey = () => `zeroemit:opening:${PACK_ID}:${level.act}`;

  function rememberOpening() {
    opened.add(level.act);
    try { localStorage.setItem(openingKey(), "1"); } catch { /* Session only. */ }
  }

  function showChapter(part: Chapter, automatic = false) {
    autoOpening = automatic && part === "opening";
    if (part === "opening") rememberOpening();
    else pendingEnding = false;
    chapter = part;
  }

  function closeChapter() {
    chapter = null;
    if (autoOpening) {
      autoOpening = false;
      document.querySelector<HTMLElement>(".screen .goal h1")?.focus({ preventScroll: true });
    }
  }

  $effect(() => {
    if (welcome || importing || mapOpen || chapter || !screens || (!anyway && window.innerWidth < 1100)) return;
    if (pendingEnding && success && !consoleProjection?.pending && ranCode === codeNow) {
      showChapter("closing", true);
    } else if (firstInAct && !mine.done && !mine.seenStory && !opened.has(level.act)) {
      try { if (localStorage.getItem(openingKey()) === "1") return; } catch { /* Session only. */ }
      showChapter("opening", true);
    }
  });

  let folded = $state(false);

  let briefingOpen = $state(false);
  // Session layout only. Keep mounted panels so folding preserves scroll, replay and drafts.
  const panels = ["levels", "console", "mission"] as const;
  const visible = $state({ levels: true, console: true, mission: true });
  let pane = $state<Pane>("mission");
  let workspace = $state<ReturnType<typeof Workspace>>();
  let hintsSection = $state<HTMLElement | null>(null);
  /** Which paid hints are unfolded: only the one just paid; all folded on arrival. Folding is free and not saved. */
  let hintOpen = $state<boolean[]>([]);
  /** The console's height under the editor, set by the player with the handle and kept across visits. */
  const CONSOLE_KEY = "zeroemit:console-height";
  const CONSOLE_DEFAULT = 220;
  const CONSOLE_MIN = 96;
  let consoleHeight = $state(readConsoleHeight());
  let workHeight = $state(0);
  // Keep the file bar out of the editor's usable height. A saved console
  // preference is only constrained on screen, never overwritten by a resize.
  const FILE_BAR = 44;
  const GRIP = 7;
  const codeMin = $derived(FILE_BAR + (flowBig ? 100 : 200));
  const consoleMax = $derived(Math.max(CONSOLE_MIN, workHeight - codeMin - GRIP));
  const consoleDefault = $derived(Math.min(CONSOLE_DEFAULT, Math.round(workHeight * 0.29)));
  const consoleShown = $derived(Math.min(consoleMax, Math.max(CONSOLE_MIN, consoleHeight ?? consoleDefault)));
  /** The progress file being imported, once read and checked. */
  let mapOpen = $state(false);
  let importing = $state.raw<ImportCheck | null>(null);
  /** Bumped when the progress is replaced from outside, to load the editor again. */
  let loads = $state(0);
  /** A short visible notice (import done, another tab), gone after a few seconds. */
  let toast = $state<string | null>(null);
  let toastTimer: ReturnType<typeof setTimeout> | null = null;
  /** Below 1100px (a small window, or a zoomed page), the player chose to go on: the grid keeps its width and the page scrolls. */
  function narrowAccepted(): boolean {
    try { return sessionStorage.getItem("zeroemit:narrow-anyway") === "1"; }
    catch { return false; }
  }
  let anyway = $state(narrowAccepted());

  function readConsoleHeight(): number | null {
    try {
      const saved = Number(globalThis.localStorage?.getItem(CONSOLE_KEY));
      return Number.isFinite(saved) && saved >= CONSOLE_MIN ? saved : null;
    } catch {
      // Storage refused (private mode, policy): the default height.
      return null;
    }
  }

  function setConsoleHeight(px: number | null): void {
    consoleHeight = px === null ? null : Math.round(Math.min(Math.max(px, CONSOLE_MIN), consoleMax));
    try {
      if (consoleHeight === null) localStorage.removeItem(CONSOLE_KEY);
      else localStorage.setItem(CONSOLE_KEY, String(consoleHeight));
    } catch {
      // Storage refused: the height lasts until the page is reloaded.
    }
  }

  /** The single-pointer alternative to dragging (WCAG 2.5.7): the console at its tallest, or back to the default. */
  const consoleTall = $derived(consoleShown >= consoleMax);
  function toggleConsole(): void {
    setConsoleHeight(consoleTall ? (consoleDefault >= consoleMax ? CONSOLE_MIN : null) : consoleMax);
  }

  function dragConsole(event: PointerEvent): void {
    if (event.button !== 0) return;
    const handle = event.currentTarget as HTMLElement;
    const startY = event.clientY, startH = consoleShown;
    handle.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent): void => setConsoleHeight(startH - (e.clientY - startY));
    const stop = (): void => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  }

  function keyConsole(event: KeyboardEvent): void {
    const step = event.shiftKey ? 96 : 24;
    const to = { ArrowUp: consoleShown + step, ArrowDown: consoleShown - step, Home: CONSOLE_MIN, End: consoleMax }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setConsoleHeight(to);
  }

  function goOnAnyway(): void {
    anyway = true;
    try {
      sessionStorage.setItem("zeroemit:narrow-anyway", "1");
    } catch {
      // Session storage refused: the choice lasts until the page is reloaded.
    }
  }

  /** Set when a new version of the game waits to take over (offline play). */
  let update = $state<(() => void) | null>(null);
  registerOffline((apply) => {
    update = apply;
    announce = t(lang, "updateReady");
  });

  function applyUpdate(): void {
    progress.flush();
    update?.();
  }

  // Reset the screen when the level changes.
  $effect.pre(() => {
    const level = current;
    // Only a level change resets the screen, not a progress save.
    untrack(() => resetScreen(level));
  });

  function resetScreen(target: GameLevel): void {
    outcome = null;
    ranCode = null;
    supplied = "";
    codeNow = progress.level(target.key).draft ?? target.starter;
    plan = null;
    planSeq++;
    flowBig = false;
    flash = null;
    replayPosition = null;
    seed = 0;
    results = null;
    success = null;
    lit = new Set();
    hintOpen = [];
    briefingOpen = true;
    chapter = null;
    pendingEnding = false;
    pane = "mission";
  }

  $effect(() => {
    if (welcome) return;
    if (location.hash !== `#/${level.id}`) history.replaceState(null, "", `#/${level.id}`);
    if (current.example) return;
    try {
      localStorage.setItem(LAST_LEVEL, current.key);
    } catch {
      // Navigation works even with storage disabled.
    }
  });

  $effect(() => {
    document.title = welcome ? "Zero Emit" : `${level.act}.${level.order} · ${level.title[lang]} · Zero Emit`;
  });

  $effect(() => {
    document.documentElement.lang = lang;
  });

  /** What the Flow band shows: the replay of the last run while the code is unchanged, else the plan. */
  const flow = $derived.by((): { trace: Trace; code: string } | null => {
    if (outcome?.kind === "done" && ranCode === codeNow && outcome.result.trace.graph.nodes.length > 0) return { trace: outcome.result.trace, code: current.files["main.nf"] ?? ranCode };
    if (plan !== null && plan.trace.graph.nodes.length > 0) return plan;
    return null;
  });

  const timeline = $derived.by(() => outcome?.kind === "done" ? consoleTimeline(outcome.result.trace, outcome.result.stdout, outcome.result.viewLines) : null);
  const consoleProjection = $derived.by(() => {
    if (outcome?.kind !== "done" || flow?.trace !== outcome.result.trace || timeline === null) return null;
    return timeline(replayPosition?.trace === flow.trace ? replayPosition.step : -1);
  });
  const workflowLine = $derived(current.editable === "main.nf"
    ? codeNow.split("\n").findIndex(line => /^\s*workflow\s*\{/.test(line)) + 1 : 0);
  const stale = $derived(outcome !== null && ranCode !== codeNow);
  const compileError = $derived(!running && !stale && outcome?.kind === "done"
    ? outcome.result.diagnostics.find(d => d.severity === "error") : undefined);
  const visibleResults = $derived(running || stale || compileError || consoleProjection?.pending ? null : results);
  const completedRun = $derived(
    !running && outcome?.kind === "done" && ranCode === codeNow && !consoleProjection?.pending ? outcome.result : null,
  );
  const practiceNote = $derived.by(() => {
    if (completedRun?.status !== "success" || !visibleResults ||
        !visibleResults.some(r => r.kind === "practice" && !r.ok) ||
        !visibleResults.every(r => r.kind !== "lines" || r.ok)) return null;
    return level.checks.find(c => "practice" in c)?.practice[lang] ?? null;
  });
  const chainProjection = $derived(
    level.id === "close-the-chain" && completedRun ? projectTreatmentChain(level.map.tiles, completedRun) : null,
  );
  const examples = $derived(lessonFiles(level.id, current.files, completedRun));
  const selectedExample = $derived(examples.find(file => file.name === supplied));
  $effect(() => {
    if (supplied && !selectedExample && !documents.includes(supplied)) supplied = "";
  });
  const displayedTiles = $derived.by(() => {
    if (chainProjection) return chainProjection.tiles;
    if (!completedRun || (level.act !== 4 && level.act !== 5 && level.act !== 8)) return level.map.tiles;
    if (level.id === "mill-dispatch") return projectFieldRun(level.map.tiles, completedRun);
    return projectTreatedTiles(level.map.tiles, completedRun);
  });

  const collectsBooms = $derived(level.id === "gather-the-booms" || level.id === "zero-emit-valley");
  const stockLabel = $derived(collectsBooms ? "compostStock" : chainProjection ? "residualSludge" : "residueStock");
  const residueStock = $derived.by(() => {
    if (!completedRun) return null;
    if (chainProjection) return chainProjection.residueStock;
    if (collectsBooms) return projectCompostStock(level.map.tiles, completedRun);
    if (level.id === "separate-residue") return projectResidueStock(level.map.tiles, completedRun);
    return null;
  });

  async function lintAndPlan(text: string): Promise<Diagnostic[] | null> {
    const key = current.key;
    const input = program(current, text);
    const diagnostics = current.editable === "main.nf" ? await sim.lint(text) : [];
    if (key !== current.key || text !== code()) return null;
    if (diagnostics !== null && !diagnostics.some((d) => d.severity === "error")) {
      const seq = ++planSeq;
      // Show the fixed pipeline's graph even before a working profile exists.
      // No task events or clock from this preview enter the player's run.
      const graph = current.editable === "nextflow.config"
        ? await sim.plan(input.code, $state.snapshot(current.files), seed)
        : await sim.plan(input.code, $state.snapshot(input.files), seed, $state.snapshot(current.level.launch), $state.snapshot(current.level.infrastructure));
      if (seq === planSeq && graph !== null) plan = { code: input.code, trace: { graph, events: [], truncated: false } };
    }
    return diagnostics;
  }

  function edited(text: string): void {
    codeNow = text;
    pendingEnding = false;
    flowBig = false;
    flash = null;
    progress.setDraft(current.key, text);
  }

  function code(): string {
    return progress.level(current.key).draft ?? current.starter;
  }

  function pick(target: GameLevel): void {
    if (!isOpen(target.key) || target.key === current.key) return;
    progress.flush();
    current = target;
    progress.setAct(target.level.act);
    void tick().then(() => document.querySelector<HTMLElement>(".screen .goal h1")?.focus({ preventScroll: true }));
  }

  async function runCode(): Promise<void> {
    if (running) return;
    supplied = "";
    running = true;
    editor?.setRunError(null);
    success = null;
    pendingEnding = false;
    workspace?.show("results");
    progress.seeStory(current.key);
    announce = t(lang, "running");
    // Plain copies: Svelte state proxies cannot cross to the worker.
    const runKey = current.key;
    const runLoads = loads;
    const source = code();
    const input = program(current, source);
    const ran = await sim.run(input.code, $state.snapshot(input.files), seed, $state.snapshot(level.checks), $state.snapshot(level.launch), $state.snapshot(level.infrastructure));
    running = false;
    // A previous level's result must never certify the next level or an imported draft.
    if (current.key !== runKey || loads !== runLoads || source !== code()) return;
    outcome = ran;
    ranCode = source;
    codeNow = source;
    results = ran.kind === "done" ? ran.checks : null;
    const error = ran.kind === "done" ? ran.result.error : null;
    if (error !== null && error.line > 0) editor?.setRunError({ severity: "error", line: error.line, column: error.column, message: error.message });
    const passed = results?.filter((r) => r.ok).length ?? 0;
    const lines = ran.kind === "done" ? ran.result.stdout.length : 0;
    announce = t(lang, "summary", { lines, ok: passed, all: results?.length ?? level.checks.length });
    if (ran.kind === "done" && results !== null && results.length > 0 && passed === results.length) {
      const replay = mine.done;
      pendingEnding = !!screens && lastInAct && !replay;
      const score = progress.succeed(runKey, source, seed);
      success = { score, replay };
      announce = `${t(lang, "certifiedLead")}. ${t(lang, "score")} ${score}.`;
    }
  }

  function reseed(): void {
    if (running) return;
    seed += 1;
    void runCode();
  }

  async function showHint(): Promise<void> {
    if (mine.hints >= 3) return;
    visible.mission = true;
    workspace?.show("help");
    progress.showHint(current.key);
    hintOpen[mine.hints - 1] = true;
    await tick();
    hintsSection?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    hintsSection?.querySelector<HTMLElement>("li:last-child summary")?.focus();
  }

  function runSolution(): void {
    if (running || !editor) return;
    editor.setCode(current.solution);
    progress.useSolution(current.key, current.solution);
    void runCode();
  }

  function resetCode(): void {
    if (!confirm(t(lang, "resetConfirm"))) return;
    supplied = "";
    editor?.setCode(current.starter);
    progress.clearDraft(current.key);
  }

  async function goToCode(line: number, column: number, pipeline = false): Promise<void> {
    suppliedMatch = undefined;
    suppliedLine = pipeline ? line : 0;
    supplied = pipeline && current.editable !== "main.nf" ? "main.nf" : "";
    await tick();
    if (!supplied) editor?.goto(line, column);
    else {
      const file = document.querySelector<HTMLElement>(".supplied");
      file?.focus({ preventScroll: true });
      const target = file?.querySelector("mark");
      if (file && target) {
        file.scrollTop += target.getBoundingClientRect().top - file.getBoundingClientRect().top - file.clientHeight / 2;
      }
    }
  }

  function startLevel(): void {
    progress.seeStory(current.key);
    void goToCode(workflowLine || 1, 1);
  }

  /** The act's first level still to play, else its last one. */
  function openAct(act: number): void {
    if (level.act === act && !visible.levels) {
      visible.levels = true;
      return;
    }
    const open = levelsOfAct(act).filter((l) => isOpen(l.key));
    const target = open.find((l) => !isDone(l.key)) ?? open.at(-1);
    if (target !== undefined) pick(target);
  }

  function say(text: string): void {
    toast = text;
    announce = text;
    if (toastTimer !== null) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = null), 5000);
  }

  function exportProgress(): void {
    const url = URL.createObjectURL(new Blob([progress.exported()], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "zeroemit-progression.json" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  async function readImport(file: File): Promise<void> {
    let value: unknown;
    try {
      value = JSON.parse(await file.text());
    } catch (error) {
      importing = { ok: false, newer: false, detail: error instanceof Error ? error.message : "JSON" };
      return;
    }
    const parsed = parseProgress(value);
    if (!parsed.ok) {
      importing = { ok: false, newer: parsed.reason === "format-newer", detail: parsed.detail };
      return;
    }
    const saved = (value as { exported?: unknown }).exported;
    importing = { ok: true, file: parsed.progress, saved: typeof saved === "string" && !Number.isNaN(Date.parse(saved)) ? saved : (parsed.progress.saved ?? null) };
  }

  /** The progress changed from outside this screen: stay on the level if it is still open, and load its code again. */
  function progressReplaced(): void {
    if (isOpen(current.key)) {
      resetScreen(current);
      loads += 1;
    } else {
      current = firstToPlay();
    }
  }

  function importChosen(how: "replace" | "merge"): void {
    if (importing === null || !importing.ok) return;
    // The dialog closes itself next, which clears `importing` and gives focus back to the Import button.
    progress.import(importing.file, how);
    progressReplaced();
    say(t(lang, "importDone", { what: levelsCertified(lang, campaignCount(progress.value)) }));
  }

  $effect(() => {
    if (!progress.reloadedFromOtherTab) return;
    untrack(() => {
      progress.reloadedFromOtherTab = false;
      progressReplaced();
      say(t(lang, "otherTab"));
    });
  });

  function pct(i: number): string {
    return `−${Math.round((HINT_PENALTIES[i] ?? 0) * 100)} %`;
  }

  function onKey(event: KeyboardEvent): void {
    if (welcome || importing || mapOpen || chapter) return;
    const optionSymbol = MAC && event.code === optionZ && !/^[a-z]$/i.test(event.key);
    if (!supplied && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
        !event.isComposing && (event.key.toLowerCase() === "z" || optionSymbol)) {
      event.preventDefault();
      if (!event.repeat) toggleWrap();
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void runCode();
    }
  }
</script>

<svelte:window onkeydown={onKey} onbeforeunload={() => progress.flush()} onhashchange={navigate} />

<Patterns />
{#if departing}
  <Departure {lang} {level} opening={firstInAct ? screens?.opening[lang] : undefined} onenter={enterGame} />
{:else if welcome}
  <Welcome {sim} {lang} {returning} {level} count={campaignCount(progress.value)} persistent={progress.persistent}
    onlang={(l) => progress.setLang(l)} onenter={enterGame}
    onfinish={() => { if (returning) enterGame(); else departing = true; }}
    onupdate={update ? applyUpdate : null} />
{/if}
<div hidden={welcome}>
<section class="narrow" class:anyway aria-labelledby="narrow-title">
  <p class="narrow-mark" aria-hidden="true">ZE</p>
  <h1 id="narrow-title">{t(lang, "narrowTitle")}</h1>
  <p>{t(lang, "narrowBody")}</p>
  <p>{t(lang, "narrowZoom")}</p>
  <button type="button" class="pill" onclick={goOnAnyway}>{t(lang, "narrowAnyway")}</button>
</section>
<a class="skip" class:anyway href="#editor-section">{t(lang, "skip")}</a>

<div class="screen" class:anyway class:no-levels={!visible.levels} style:--act="var(--act-plot)">
  {#if mapOpen}
    <Campaign {current} {lang} {isOpen} {isDone} onpick={pick} onclose={() => mapOpen = false} />
  {/if}
  {#if screens && chapter && !welcome}
    <ActStory {screens} {lang} part={chapter} epilogue={finalAct} onclose={closeChapter} />
  {/if}
  <Nav {finalAct} onstory={screens ? part => showChapter(part) : null} expanded={visible.levels} onmap={() => mapOpen = true} act={level.act} current={current.key} {lang} {isDone} {isOpen} onpick={pick} onlang={(l) => progress.setLang(l)} onact={openAct} onhome={showWelcome} onexport={exportProgress} onimport={(file) => void readImport(file)} />

  <header class="head">
    <p class="num" aria-label="{t(lang, 'act')} {level.act}, {level.order}">{level.act}.{level.order}</p>
    <div class="goal">
      <h1 class="visually-hidden" tabindex="-1">{level.act}.{level.order} · {level.title[lang]}</h1>
      <p><Rich text={level.goal[lang]} /></p>
    </div>
    <div class="panels" role="group" aria-label={t(lang, "layout")}>
      {#each panels as panel}
        {@const label = t(lang, panel === "levels" ? "levelList" : panel === "mission" ? "missionPanel" : "console")}
        {@const failed = panel === "console" && outcome && (outcome.kind !== "done" || outcome.result.status === "error")}
        {@const result = panel === "mission" && outcome !== null}
        <button type="button" aria-controls={panel} aria-expanded={visible[panel]} aria-label={label}
          title={t(lang, visible[panel] ? "hidePanel" : "showPanel", { panel: label })}
          onclick={() => visible[panel] = !visible[panel]}>
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <rect x="2" y="3" width="18" height="16" rx="2.5" />
            <path d={panel === "levels" ? "M8 3V19" : panel === "console" ? "M2 13H20" : "M14 3V19"} />
            {#if visible[panel]}
              <path fill="currentColor" stroke="none" d={panel === "levels" ? "M3 4H8V18H3Z" : panel === "console" ? "M3 13H19V18H3Z" : "M14 4H19V18H14Z"} />
            {/if}
          </svg>
          {#if !visible[panel] && !running && ranCode === codeNow && (failed || result)}
            <span class="badge" class:passed={success !== null} aria-hidden="true">{success ? "✓" : "!"}</span>
          {/if}
        </button>
      {/each}
    </div>
    <div class="actions">
      {#if mine.hints < 3}
        <button
          type="button"
          class="pill"
          onclick={showHint}
          aria-describedby="hint-cost"
        >
          <Icon name="hint" />
          {t(lang, "hint")}
          <span class="cost">{mine.hints + 1}/3 · {pct(mine.hints)}</span>
        </button>
        <span id="hint-cost" class="visually-hidden">{t(lang, "hintCost", { pct: pct(mine.hints).replace("−", "") })}</span>
      {:else}
        <button type="button" class="pill" disabled>{t(lang, "hintAll")}</button>
      {/if}
      <button type="button" class="pill go" onclick={runCode} disabled={running} aria-keyshortcuts={MAC ? "Meta+Enter" : "Control+Enter"}>
        <Icon name="play" />
        {running ? t(lang, "running") : outcome === null ? t(lang, "run") : t(lang, "rerun")}
        <kbd>{MAC ? "⌘" : "Ctrl"} ↵</kbd>
      </button>
    </div>
  </header>

  <main class="body" class:no-mission={!visible.mission} class:flow-wide={flow !== null && flowBig}>
    <div class="left" class:with-flow={flow !== null} class:flow-big={flowBig} class:flow-folded={folded}>
    {#if flow !== null}
      <Flow
        trace={flow.trace}
        code={flow.code}
        stdout={outcome?.kind === "done" && flow.trace === outcome.result.trace ? outcome.result.stdout : undefined}
        viewLines={outcome?.kind === "done" && flow.trace === outcome.result.trace ? outcome.result.viewLines : undefined}
        {seed}
        tiles={level.map.tiles}
        {lang}
        big={flowBig}
        {folded}
        onfold={() => { folded = !folded; flowBig = false; }}
        ontoggle={() => (flowBig = !flowBig)}
        onreseed={seedMatters(flow.trace.graph) ? reseed : undefined}
        busy={running}
        onview={(line) => (flash = line)}
        onposition={(trace, step) => (replayPosition = { trace, step })}
        onlight={(tiles) => (lit = tiles)}
        ongoto={(l, c) => void goToCode(l, c, true)}
      />
    {/if}
    <div class="work" class:auto-height={consoleHeight === null} class:no-console={!visible.console} bind:clientHeight={workHeight} style:--code-min="{codeMin}px" style:--console-h="{consoleShown}px">
    <section class="code" id="editor-section" aria-label={editorLabel}>
      <div class="file">
        {#if documents.length || examples.length}
          <select class="fname" aria-label={t(lang, "openFile")} bind:value={supplied} onchange={() => { suppliedLine = 0; suppliedMatch = undefined; }}>
            <option value="">{current.editable}</option>
            {#each documents as file}
              <option value={file}>{file}</option>
            {/each}
            {#each examples as file}
              <option value={file.name}>{file.name.split("/").at(-1)}</option>
            {/each}
          </select>
        {:else}
          <span class="fname">{current.editable}</span>
        {/if}
        {#key `${current.key}:${loads}`}
          <EditorNavigation {lang} {editor} {say} files={current.files} bind:supplied bind:suppliedLine bind:match={suppliedMatch}
            enabled={!selectedExample} mac={MAC} draft={codeNow} />
        {/key}
        {#if !supplied}
          <button
            type="button"
            class="pill quiet wrap"
            class:overflow={overflow && !wrap}
            aria-pressed={wrap}
            aria-keyshortcuts="Alt+Z"
            title="{t(lang, 'wordWrap')} ({MAC ? 'Option' : 'Alt'}+Z)"
            onmousedown={event => event.preventDefault()}
            onclick={toggleWrap}
          >
            <Icon name="wrap" size={18} />
            <span class="visually-hidden">{t(lang, "wordWrap")}</span>
            {#if overflow && !wrap}<span>{wrapShortcut}</span>{/if}
          </button>
        {/if}
        <button type="button" class="pill quiet" onclick={resetCode} disabled={running} title={t(lang, "reset")}>
          <Icon name="reset" size={14} />{t(lang, "resetShort")}
        </button>
        <button
          type="button"
          class="pill quiet solution"
          onclick={runSolution}
          disabled={running}
          title={t(lang, "solutionHelp")}
          aria-describedby="solution-help"
        >{t(lang, "solution")}</button>
        <span id="solution-help" class="visually-hidden">{t(lang, "solutionHelp")}</span>
      </div>
      {#if selectedExample}
        {#key selectedExample.name}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling of a read-only document) -->
          <div class="supplied" role="region" aria-label={supplied} tabindex="0">
            <LessonFile file={selectedExample} {lang} />
          </div>
        {/key}
      {:else if supplied && current.files[supplied]}
        {@const source = current.files[supplied] ?? ""}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex (keyboard scrolling of a read-only document) -->
        <div class="supplied" role="region" aria-label={supplied} tabindex="0">
          <p>{t(lang, "readOnly")} · {supplied}</p>
          {#if suppliedMatch}
            <pre>{source.slice(0, suppliedMatch.from)}<mark>{source.slice(suppliedMatch.from, suppliedMatch.to)}</mark>{source.slice(suppliedMatch.to)}</pre>
          {:else}
            <pre>{#each source.split(/(?<=\n)/) as row, i}{#if suppliedLine === i + 1}<mark>{row}</mark>{:else}{row}{/if}{/each}</pre>
          {/if}
        </div>
      {/if}
      {#key `${current.key}:${loads}`}
        <Editor
          bind:this={editor}
          code={code()}
          label={editorLabel}
          help={t(lang, "editorHelp")}
          {wrap}
          onoverflow={value => overflow = value}
          onchange={edited}
          onrun={() => void runCode()}
          lint={lintAndPlan}
        />
      {/key}
    </section>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      class="resize"
      role="separator"
      tabindex="0"
      aria-orientation="horizontal"
      aria-controls="console"
      aria-label={t(lang, "consoleResize")}
      aria-valuemin={CONSOLE_MIN}
      aria-valuemax={consoleMax}
      aria-valuenow={consoleShown}
      aria-valuetext="{consoleShown} px"
      title={t(lang, "consoleResizeHelp")}
      onpointerdown={dragConsole}
      onkeydown={keyConsole}
      ondblclick={() => setConsoleHeight(null)}
    ></div>
    <Console {stale} source={ranCode ?? ""} {practiceNote} filename={current.editable} {outcome} {running} {lang} resolveReferences={(text) => tilesNamed(text, tileIds)} {flash} projection={consoleProjection} onlight={(tiles) => (lit = tiles)} ongoto={(l, c) => void goToCode(l, c)} tall={consoleTall} ontoggleheight={consoleMax > CONSOLE_MIN ? toggleConsole : undefined} />
    </div>
    </div>

    {#snippet references()}
      <div class="links">
        <span>{t(lang, "docs")}</span>
        {#each level.docs as url}
          <a href={url} target="_blank" rel="noopener noreferrer">{lessonTopic(url, lang)}</a>
        {/each}
      </div>
    {/snippet}

    {#key `${current.key}:${loads}`}
      <Workspace {lang} bind:this={workspace} bind:active={pane} visible={visible.mission}>
        {#snippet mission()}
          {#if mine.done}
            <div class="record">
              <span><Icon name="check" /> {t(lang, "certifiedLead")}</span>
              {#if mine.best}<span>{t(lang, "savedScore")} {mine.best.score}/100</span>{/if}
              {#if next && !isDone(next.key)}
                <button type="button" onclick={() => next && pick(next)}>{t(lang, "next")} {next.level.act}.{next.level.order} <Icon name="arrow" /></button>
              {/if}
            </div>
          {/if}
          <details class="briefing" bind:open={briefingOpen} ontoggle={() => { if (!briefingOpen) progress.seeStory(current.key); }}>
            <summary>{level.title[lang]}</summary>
            {#if fieldArt.jetty}
              {#if briefingOpen}
                <div class="field jetty"><Jetty sailing={fieldArt.sailing} /></div>
              {/if}
            {:else}
              <img class="field" class:workshop={fieldArt.pixelated} src={fieldArt.src} alt="" />
            {/if}
            <div class="story">
              <p><Rich text={level.story[lang]} /></p>
              {@render references()}
            </div>
          </details>

          <div class="mission-actions">
            <button type="button" class="pill" onclick={startLevel}>{t(lang, workflowLine > 8 ? "editWorkflow" : "start")}</button>
            <button type="button" class="text-action" onclick={() => workspace?.show("results", true)}>{t(lang, "seeChecks")} <Icon name="arrow" /></button>
          </div>
        {/snippet}
        {#snippet results()}
          {#if running}
            <p class="feedback">{t(lang, "running")}</p>
          {:else if stale}
            <p class="feedback" role="status">{t(lang, "staleRun")}</p>
          {:else if compileError}
            {@const diagnostic = compileError}
            <div class="feedback error">
              <strong>{t(lang, "checkCode")}</strong>
              <button type="button" class="text-action" onclick={() => void goToCode(diagnostic.line, diagnostic.column)}>{t(lang, "showError")} · {current.editable}:{diagnostic.line}</button>
            </div>
          {:else if consoleProjection?.pending}
            <p class="feedback">{t(lang, "replayPending")}</p>
          {/if}
          {#if success !== null && !stale}
            <section class="success" aria-labelledby="success-title">
              <div class="stamp" aria-hidden="true">
                <span class="stamp-num">{level.act}.{level.order}</span>
                <span class="stamp-word">{t(lang, "certified")}</span>
              </div>
              <div class="success-text">
                <h2 id="success-title">{t(lang, "certifiedLead")}</h2>
                <p class="score">{t(lang, "score")} <span class="mono">{success.score}</span><span class="of">/100</span></p>
                <p class="note">{t(lang, success.score === 0 ? "solutionNote" : "scoreNote")}</p>
              </div>
              {#if budgetResult?.kind === "treatment-budget" && budgetResult.comparison && ranCode === codeNow}
                <Comparison {lang} levelId={level.id} score={budgetResult.comparison} compost={outcome?.kind === "done" && level.id === "zero-emit-valley" ? projectCompostStock(level.map.tiles, outcome.result) : null} />
              {/if}
              {#if level.id === "metadata-travels"}
                <img class="field workshop" src={dispatched} alt="" />
              {/if}
              {#if level.debrief}
                <p class="debrief"><Rich text={level.debrief[lang]} /></p>
              {/if}
              <div class="success-actions">
                {#if pendingEnding}
                  <button type="button" class="pill go" onclick={() => showChapter("closing")}>{t(lang, finalAct ? "epilogue" : "closing")} <Icon name="arrow" /></button>
                {:else if next && (success.replay || !isDone(next.key))}
                  <button type="button" class="pill go" onclick={() => next && pick(next)}>
                    {t(lang, "next")} <span class="mono">{next.level.act}.{next.level.order}</span>
                    <Icon name="arrow" />
                  </button>
                {:else if resumeTarget}
                  <p class="note">
                    {#if !next}{t(lang, "investigationEnd")} {/if}
                    {t(lang, unfinished.length === 1 ? "oneLeft" : "missionsLeft", { n: unfinished.length })}
                  </p>
                  <button type="button" class="pill go" onclick={() => resumeTarget && pick(resumeTarget)}>
                    {t(lang, "resumeMissing")} <span class="mono">{resumeTarget.level.act}.{resumeTarget.level.order}</span>
                    <Icon name="arrow" />
                  </button>
                {:else}
                  <p class="note">{t(lang, "campaignEnd")}</p>
                {/if}
              </div>
            </section>
          {/if}

          <Expected run={completedRun} waiting={stale || !!compileError || running} checks={level.checks} results={visibleResults} pending={!!consoleProjection?.pending} {lang} />
          <Checks checks={level.checks} results={visibleResults} pending={!!consoleProjection?.pending} {lang} />
          {#if !running && ranCode === codeNow && outcome?.kind === "done" && !consoleProjection?.pending && outcome.result.taskDiagnostics?.length}
            <TaskDiagnostics tasks={outcome.result.taskDiagnostics} {lang} />
          {/if}
          {#if !success && !running && !stale && outcome && !consoleProjection?.pending}
            <div class="reference-block">{@render references()}</div>
          {/if}
        {/snippet}
        {#snippet plot()}
          <details class="parcel" open>
            <summary>{t(lang, "plot")} <span>{displayedTiles.length} {t(lang, displayedTiles.length > 1 ? "tiles" : "tile")}</span></summary>
            {#if import.meta.env.VITE_RC_BIOME === "1" && pane === "plot" && visible.mission}
              <RcBiomeView tiles={displayedTiles} threshold={level.map.threshold} {lang} {lit} />
            {/if}
            <DepartureBand tiles={displayedTiles} route={routeNote(lang, level)} {lang} {lit} />
            {#if residueStock !== null}
              <p class="mono" data-stock={stockLabel} style="padding: 0 20px 12px">{t(lang, stockLabel)} : {residueStock} {t(lang, "residueUnits")}</p>
            {/if}
          </details>
        {/snippet}
        {#snippet help()}
          <div class="reference-block">
            {@render references()}
            <p>{t(lang, "freeHelp")}</p>
          </div>
          {#if mine.hints > 0}
            <section class="hints" aria-labelledby="hints-title" bind:this={hintsSection}>
              <h2 id="hints-title">{t(lang, "hintsDone")} <span class="mono">{mine.hints}/3</span></h2>
              <ol>
                {#each level.hints.slice(0, mine.hints) as hint, i (i)}
                  <li>
                    <details bind:open={hintOpen[i]}>
                      <summary>
                        <span class="hint-num" aria-hidden="true">{i + 1}</span>
                        <span class="hint-name">{t(lang, "hintNumber", { n: i + 1 })}</span>
                        <span class="hint-cost">{pct(i)}</span>
                      </summary>
                      <p><Rich text={hint[lang]} /></p>
                    </details>
                  </li>
                {/each}
              </ol>
            </section>
          {/if}
          {#if mine.hints < 3}
            <div class="reveal">
              <button class="pill" type="button" onclick={showHint}>
                <Icon name="hint" />{t(lang, "nextHint", { n: mine.hints + 1 })} · {pct(mine.hints)}
              </button>
            </div>
          {/if}
          <p class="solution-cost">{t(lang, "solutionHelp")}</p>
        {/snippet}
      </Workspace>
    {/key}
  </main>
</div>

<p class="visually-hidden" role="status" aria-live="polite">{announce}</p>
<div class="notices">
  {#if update !== null}
    <p class="notice update">{t(lang, "updateReady")} <button type="button" onclick={applyUpdate}>{t(lang, "updateApply")}</button></p>
  {/if}
  {#if toast !== null}<p class="notice">{toast}</p>{/if}
  {#if !progress.persistent}<p class="notice" role="status">{t(lang, "storageOff")}</p>{/if}
</div>
{#if importing !== null}
  <ImportDialog {lang} check={importing} here={progress.value} onchoose={importChosen} onclose={() => (importing = null)} />
{/if}

</div>

<style>
  .skip {
    position: absolute;
    left: 88px;
    top: -60px;
    z-index: 10;
    padding: 8px 14px;
    border-radius: var(--radius-pill);
    background: var(--ink);
    color: #fff;
  }

  .skip:focus {
    top: 18px;
  }

  .narrow {
    display: none;
  }

  /* Desktop only (docs/12-ecran-de-jeu.md, section 7): say so instead of a grid that scrolls sideways. */
  @media (max-width: 1099px) {
    .narrow {
      display: grid;
      align-content: center;
      gap: 12px;
      min-height: 100vh;
      padding: 32px 28px;
      background: var(--ink);
      color: #fff;
    }

    .narrow h1 {
      font-size: 26px;
      font-weight: 600;
      line-height: 1.2;
      color: #fff;
      text-wrap: balance;
    }

    .narrow p {
      max-width: 40ch;
      font-size: 16px;
      line-height: 1.55;
      color: #c3ccd7;
    }

    .narrow .narrow-mark {
      justify-self: start;
      font: 600 14px var(--font-code);
      color: #fff;
      padding-bottom: 6px;
      border-bottom: 2px solid var(--treated);
    }

    .narrow .pill {
      justify-self: start;
      margin-top: 8px;
      border-color: #fff;
      background: #fff;
      color: var(--ink);
    }

    .narrow .pill:hover {
      background: var(--hair2);
    }

    .narrow .pill:focus-visible {
      outline-color: #fff;
    }

    .narrow.anyway {
      display: none;
    }

    .screen:not(.anyway),
    .skip:not(.anyway) {
      display: none;
    }
  }

  .screen {
    display: grid;
    grid-template-columns: 56px 232px minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    grid-template-areas:
      "rail list head"
      "rail list body";
    height: 100vh;
    min-width: 1100px;
    min-height: 600px;
  }

  .screen.no-levels {
    grid-template-columns: 56px 0 minmax(0, 1fr);
  }

  .head {
    --header-limit: max(72px, 100vh - 554px);
    grid-area: head;
    display: flex;
    align-items: center;
    gap: 22px;
    min-height: min(84px, var(--header-limit));
    padding: 12px 24px 12px 28px;
    background: var(--paper);
    border-bottom: 1px solid var(--hair);
  }

  .num {
    font: 600 30px/1 var(--font-code);
    color: var(--act);
    letter-spacing: -0.02em;
  }

  .goal {
    flex: 1;
    min-width: 0;
  }

  .goal p {
    max-height: calc(var(--header-limit) - 25px);
    overflow: auto;
    overflow-wrap: anywhere;
    font-size: 17px;
    font-weight: 500;
    line-height: 1.35;
    max-width: 75ch;
    text-wrap: pretty;
  }

  .goal :global(code),
  .story :global(code),
  .hints :global(code) {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--wash);
    border: 1px solid var(--hair2);
    font-size: 0.86em;
    white-space: nowrap;
  }

  .goal :global(code) { white-space: normal; }

  .story :global(code),
  .hints :global(code) {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    box-decoration-break: clone;
  }

  .panels {
    display: flex;
    border-right: 1px solid var(--hair);
    padding-right: 12px;
  }

  .panels button {
    display: grid;
    place-items: center;
    position: relative;
    width: 34px;
    height: 34px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--mute);
    cursor: pointer;
  }

  .panels button[aria-expanded="true"] { color: var(--ink); }
  .panels button:hover { color: var(--act); background: var(--act-wash); }

  .badge {
    position: absolute;
    top: -2px;
    right: -1px;
    border-radius: 50%;
    width: 16px;
    font: 600 12px/16px var(--font-ui);
    color: white;
    background: var(--fault);
  }

  .badge.passed { background: var(--treated-deep); }

  @media (max-width: 1399px) {
    .head { gap: 12px; padding: 10px 14px; }
    .panels { padding-right: 8px; }
    .head .actions { gap: 6px; }
    .actions .pill { padding-inline: 12px; gap: 5px; }
    .actions kbd { display: none; }
    .goal p { font-size: 16px; }
  }

  @media (max-height: 710px) {
    .head { padding-block: 5px; }
    .goal p { font-size: 15px; line-height: 20px; max-height: calc(var(--header-limit) - 8px); }
  }

  @media (max-height: 710px) and (max-width: 1399px) {
    .head { padding-block: 2px; }
    .head .actions { flex-direction: column; gap: 2px; align-items: stretch; }
    .actions .pill { height: 30px; justify-content: center; }
    .actions .pill:not(.go) { border-color: transparent; }
  }

  .actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }


  .cost {
    font-size: 13px;
    color: var(--mute);
    font-family: var(--font-code);
  }

  kbd {
    padding: 1px 6px;
    border-radius: 5px;
    background: rgb(27 35 48 / 0.3);
    font-size: 12px;
    font-weight: 500;
  }

  .body {
    grid-area: body;
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(368px, 32vw, 560px);
    min-height: 0;
    transition: grid-template-columns 0.45s var(--ease-out);
  }

  /* Explicitly enlarged: the flow takes width from the side column too. */
  .body.flow-wide {
    grid-template-columns: minmax(0, 2fr) minmax(360px, 1fr);
  }

  @media (prefers-reduced-motion: reduce) {
    .body {
      transition: none;
    }
  }

  .body.no-mission {
    grid-template-columns: minmax(0, 1fr);
  }

  .no-console .resize, .no-console :global(.console) {
    display: none;
  }

  /* The left column: the code alone, or the Flow band above it (paper blocks on the ground). */
  .left {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
    border-right: 1px solid var(--hair);
  }

  .left.with-flow {
    /* Leave 200px for CodeMirror and 96px for the terminal, even at 600px. */
    grid-template-rows: minmax(clamp(154px, 100% - 366px, 180px), 32fr) minmax(358px, 68fr);
    overflow-y: auto;
    gap: 1px;
    padding: 0;
    background: var(--ground);
    transition: grid-template-rows 0.45s var(--ease-out);
  }

  .left.with-flow.flow-big {
    grid-template-rows: minmax(240px, 60fr) minmax(258px, 40fr);
  }

  .left.with-flow:has(.no-console) {
    grid-template-rows: minmax(180px, 32fr) minmax(255px, 68fr);
  }

  .left.with-flow.flow-big:has(.no-console) {
    grid-template-rows: minmax(240px, 60fr) minmax(155px, 40fr);
  }

  .left.with-flow.flow-folded,
  .left.with-flow.flow-folded:has(.no-console) {
    grid-template-rows: 36px minmax(0, 1fr);
  }

  @media (prefers-reduced-motion: reduce) {
    .left.with-flow {
      transition: none;
    }
  }

  /* The editor above, the console docked below it like an editor's terminal panel. */
  .work {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    /* Protect the code even before ResizeObserver adjusts a saved console height. */
    grid-template-rows: minmax(var(--code-min), 1fr) auto minmax(96px, var(--console-h));
    min-height: 0;
    background: var(--paper);
  }

  /* Use the same rounded height as the separator even on the first frame
     after the Flux opens. ResizeObserver updates the ARIA values later. */
  @supports (height: round(nearest, 29%, 1px)) {
    .work.auto-height:not(.no-console) {
      --default-console: round(nearest, round(nearest, 100%, 1px) * .29, 1px);
      grid-template-rows: minmax(var(--code-min), 1fr) auto minmax(96px, min(220px, var(--default-console)));
    }
  }

  .work.no-console {
    grid-template-rows: minmax(var(--code-min), 1fr);
  }

  .resize {
    position: relative;
    height: 7px;
    background: var(--term-edge);
    cursor: row-resize;
    touch-action: none;
  }

  /* A grip in the middle, and a wider hit area than the visible strip. */
  .resize::before {
    content: "";
    position: absolute;
    inset: -9px 0 -8px;
  }

  .resize::after {
    content: "";
    position: absolute;
    left: 50%;
    top: 2px;
    width: 36px;
    height: 3px;
    margin-left: -18px;
    border-radius: 2px;
    background: var(--term-grip);
    transition: background 0.15s;
  }

  .resize:hover::after,
  .resize:focus-visible::after {
    background: var(--term-ink);
  }

  .resize:focus-visible {
    outline-color: color-mix(in oklab, var(--act) 45%, white);
    outline-offset: -3px;
  }

  .code {
    display: flex;
    flex-direction: column;
    min-height: 0;
    background: var(--paper);
  }

  .file {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 44px;
    padding: 0 10px 0 0;
    background: var(--wash);
    border-bottom: 1px solid var(--hair);
  }

  .file:has(:global(.find-bar)) > :is(.fname, .pill) { display: none; }

  .file .pill {
    height: 30px;
    padding-inline: 9px;
    font-size: 13px;
    border-radius: 5px;
    border-color: transparent;
    background: transparent;
    white-space: nowrap;
  }

  .file .pill:hover { background: var(--ground); color: var(--ink); }
  .file .solution { border-color: var(--hair); }
  .file .fname {
    display: flex;
    align-items: center;
    padding-inline: 14px;
    height: 100%;
    border: none;
    border-radius: 0;
    border-right: 1px solid var(--hair);
    box-shadow: inset 0 2px var(--act);
    background: var(--paper);
  }

  .fname {
    margin-right: auto;
    font: 600 13px var(--font-code);
    color: var(--ink2);
  }

  /* The editor hides CodeMirror's outline: its file bar shows the focus instead. */
  .code:has(:global(.cm-editor.cm-focused)) .file {
    border-bottom-color: var(--act);
    box-shadow: inset 0 -1px 0 var(--act);
  }

  .code:has(:global(.cm-editor.cm-focused)) .fname {
    color: var(--act);
  }

  select.fname {
    min-width: 0;
    padding-inline: 8px;
    cursor: pointer;
  }

  .file:has(select) { padding-inline: 0 8px; gap: 5px; }
  .file:has(select) button:not(.wrap) { padding-inline: 9px; white-space: nowrap; }

  @media (max-width: 1200px) {
    .file:has(select) button:not(.wrap) { padding-inline: 5px; }
    .file:has(select) .fname { padding-inline: 6px; }
  }

  .file .wrap {
    flex: none;
    width: 34px;
    justify-content: center;
    padding: 0;
  }

  .file .wrap.overflow {
    width: auto;
    gap: 4px;
    padding-inline: 5px;
    color: var(--act);
    background: var(--act-wash);
    font-size: 12px;
  }

  .file .wrap[aria-pressed="true"] {
    border-color: var(--act);
    color: var(--paper);
    background: var(--act);
  }

  .file .wrap[aria-pressed="true"]:hover {
    background: var(--ink2);
  }

  .code:has(.supplied) :global(.editor) { display: none; }
  .supplied { min-height: 0; overflow: auto; padding: 12px 20px; }
  .supplied p { color: var(--ink2); font-weight: 600; margin-bottom: 12px; }
  .supplied pre { font: 14px/22px var(--font-code); white-space: pre-wrap; overflow-wrap: anywhere; }
  .supplied mark { color: inherit; background: color-mix(in oklab, var(--act) 20%, transparent); box-shadow: -3px 0 var(--act); }
  .supplied:focus-visible { outline-offset: -3px; }

  .code :global(.editor) {
    flex: 1;
  }

  .record, .mission-actions, .feedback {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    align-items: center;
    justify-content: space-between;
    padding: 14px 18px;
    font-size: 14px;
    font-weight: 600;
  }
  @media (max-height: 710px) {
    .mission-actions { padding-block: 8px; }
    .mission-actions .pill { height: 34px; }
  }
  .record { color: var(--treated-deep); background: var(--treated-wash); font-size: 13px; }
  .record span, .record button, .text-action { display: inline-flex; align-items: center; gap: 6px; }
  .record button, .text-action {
    color: var(--act);
    font-weight: 600;
    font-size: 14px;
    background: none;
    border: none;
    min-height: 32px;
    cursor: pointer;
  }
  .record button:hover, .text-action:hover { text-decoration: underline; text-underline-offset: 3px; }
  .feedback { background: var(--act-wash); }
  .feedback.error { color: var(--fault); background: var(--fault-wash); }
  .reference-block, .solution-cost, .reveal { padding: 18px 20px; }
  .reference-block p, .solution-cost { color: var(--ink2); font-size: 14px; line-height: 1.5; }
  .reference-block p { margin-top: 12px; }
  .reference-block .links { flex-direction: column; gap: 6px; }
  .reference-block .links span { font-size: 16px; color: var(--ink); font-weight: 600; }

  .mono {
    font-family: var(--font-code);
  }

  .parcel summary span { margin-left: auto; font-size: 13px; font-weight: 400; color: var(--mute); }
  .parcel :global(.band .head) { padding-top: 6px; }

  /* Briefing */
  :is(.briefing, .parcel) summary {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 20px;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    list-style: none;
  }

  .briefing summary { font-size: 18px; letter-spacing: -0.02em; }

  :is(.briefing, .parcel) summary::-webkit-details-marker {
    display: none;
  }

  :is(.briefing, .parcel) summary::before {
    content: "";
    width: 7px;
    height: 7px;
    border-right: 1.75px solid var(--ink2);
    border-bottom: 1.75px solid var(--ink2);
    transform: rotate(-45deg);
    transition: transform 0.2s var(--ease-out);
  }

  :is(.briefing, .parcel)[open] summary::before {
    transform: rotate(45deg);
  }

  .field {
    display:block;
    width:100%;
    height:clamp(94px, 16svh, 160px);
    object-fit:cover;
    object-position:50% 60%;
    margin-bottom:14px;
  }

  .field.jetty { max-height: 125px; }
  .field.workshop { image-rendering: pixelated; object-position: 50% 44%; }

  .success .field {
    grid-column: 1 / -1;
    min-width: 0;
    margin: 0;
  }

  .story {
    display: grid;
    gap: 12px;
    justify-items: start;
    padding: 0 20px 18px;
    font-size: 15px;
    line-height: 1.6;
    max-width: 68ch;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 14px;
    color: var(--ink2);
    font-size: 14px;
  }

  .links a {
    min-height: 24px;
    overflow-wrap: anywhere;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  /* Hints */
  .hints {
    padding: 14px 20px 16px;
  }

  .hints h2 {
    font-size: 14px;
    font-weight: 600;
    margin-bottom: 8px;
  }

  .hints li {
    font-size: 14px;
    line-height: 1.55;
    animation: settle 0.42s var(--ease-out);
  }

  .hints li + li {
    border-top: 1px dashed var(--hair);
  }

  .hints summary {
    display: grid;
    grid-template-columns: 22px 1fr auto 12px;
    gap: 10px;
    align-items: baseline;
    padding: 8px 0;
    cursor: pointer;
    list-style: none;
  }

  .hints summary::-webkit-details-marker {
    display: none;
  }

  /* The chevron at the end, turned down when the hint is open. */
  .hints summary::after {
    content: "";
    width: 6px;
    height: 6px;
    border-right: 1.5px solid var(--ink2);
    border-bottom: 1.5px solid var(--ink2);
    transform: translateY(-2px) rotate(45deg);
    transition: transform 0.2s var(--ease-out);
  }

  .hints details:not([open]) summary::after {
    transform: rotate(-45deg);
  }

  .hints summary:hover .hint-name {
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .hint-name {
    font-weight: 500;
  }

  .hints details p {
    padding: 0 0 10px 32px;
  }

  .hint-num {
    font: 600 13px var(--font-code);
    color: var(--act);
  }

  .hint-cost {
    font: 12px var(--font-code);
    color: var(--mute);
  }

  /* Success: the one authored moment. */
  .success {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 10px 16px;
    align-items: center;
    padding: 18px 16px;
    background: var(--treated-wash);
  }

  .stamp {
    display: grid;
    place-items: center;
    width: 118px;
    height: 118px;
    border-radius: 50%;
    border: 3px solid var(--treated);
    box-shadow:
      inset 0 0 0 5px var(--treated-wash),
      inset 0 0 0 6.5px var(--treated);
    color: var(--treated-deep);
    transform: rotate(-8deg);
    animation: stamp 0.55s var(--ease-out) both;
  }

  .stamp-num {
    font: 600 22px/1 var(--font-code);
    align-self: end;
  }

  .stamp-word {
    align-self: start;
    margin-top: 6px;
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  @keyframes stamp {
    0% {
      opacity: 0;
      transform: rotate(-22deg) scale(1.7);
      filter: blur(3px);
    }
    60% {
      opacity: 1;
      transform: rotate(-6deg) scale(0.94);
      filter: blur(0);
    }
    100% {
      transform: rotate(-8deg) scale(1);
    }
  }

  .success h2 {
    font-size: 20px;
    font-weight: 600;
    color: var(--treated-deep);
  }

  .score {
    margin-top: 2px;
    font-size: 15px;
  }

  .score .mono {
    font-size: 20px;
    font-weight: 600;
    margin-left: 4px;
  }

  .of {
    color: var(--ink2);
    font-family: var(--font-code);
  }

  .note {
    margin-top: 4px;
    font-size: 13px;
    color: var(--ink2);
    max-width: 52ch;
  }

  .success > .debrief,
  .success-actions {
    grid-column: 1 / -1;
  }

  .debrief {
    font-size: 15px;
    line-height: 1.55;
    max-width: 62ch;
  }

  .success-actions {
    display: grid;
    justify-items: end;
    gap: 8px;
    justify-self: end;
  }

  @media (max-width: 1300px) {
    .success {
      gap: 14px;
      padding-inline: 14px;
    }

    .success-actions .pill {
      padding-inline: 12px;
    }
  }

  @keyframes settle {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
  }

  .notices {
    position: fixed;
    left: 50%;
    bottom: 18px;
    transform: translateX(-50%);
    display: grid;
    justify-items: center;
    gap: 8px;
    pointer-events: none;
  }

  .notice {
    animation: settle 0.3s var(--ease-out);
    padding: 10px 18px;
    border-radius: var(--radius-pill);
    background: var(--ink);
    color: #fff;
    font-size: 14px;
  }

  .notice.update {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 6px 6px 6px 18px;
    pointer-events: auto;
  }

  .notice.update button {
    height: 32px;
    padding: 0 14px;
    border: 0;
    border-radius: var(--radius-pill);
    background: var(--paper);
    color: var(--ink);
    font-weight: 600;
    cursor: pointer;
  }

  .notice.update button:hover {
    background: var(--hair2);
  }

  .notice.update button:focus-visible {
    outline-color: #fff;
  }
</style>
