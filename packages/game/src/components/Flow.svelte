<script lang="ts">
  import type { Tile } from "@zeroemit/levels";
  import type { Trace, TraceEvent } from "@zeroemit/sim";
  import { globToRegex } from "@zeroemit/sim/glob";
  import { untrack } from "svelte";
  import RcFlowView from "./RcFlowView.svelte";
  import { cubicOut } from "svelte/easing";
  import { fade } from "svelte/transition";
  import { COLUMN_TOP, compactLayout, tokenGroups, gathers, layout, placeTokens, Replay, ROW_H, ROWS, STATION_R, tileOf, visibleSteps, waits, type FlowLayout, type PlacedNode, type Token } from "../lib/flow.js";
  import { tilesNamed } from "../lib/checks.js";
  import { t, type Lang, type UiKey } from "../lib/i18n.js";
  import { shapeOf, TOKEN_H, type TokenShape } from "../lib/token.js";
  import Icon from "./Icon.svelte";
  import { barSegments, cardPath, docPath, ROUND, steppedRect } from "../lib/pixel.js";
  import { pollutantFill } from "./Patterns.svelte";
  import Rich from "./Rich.svelte";
  import TileDetail, { BAR_FULL, entries } from "./TileDetail.svelte";

  /** The pollution bar of a tile token: 4 units high, under the id. */
  const BAR_Y = 5;
  const BAR_H = 4;

  interface Props {
    /** The trace of the last run, or a plan only (no events) before it. */
    trace: Trace;
    /** The code the trace comes from, to read each call's arguments. */
    code: string;
    stdout?: readonly string[] | undefined;
    viewLines?: readonly string[] | undefined;
    seed: number;
    tiles: readonly Tile[];
    lang: Lang;
    big: boolean;
    folded: boolean;
    onfold: () => void;
    ontoggle: () => void;
    /** Run again with another seed; absent when the seed cannot change this pipeline. */
    onreseed?: (() => void) | undefined;
    /** A run is under way: another seed must wait for it. */
    busy?: boolean;
    /** The console line `view` is printing now, or null. */
    onview: (stdout: number | null) => void;
    /** The single event cursor observed by all host views. */
    onposition: (trace: Trace, step: number) => void;
    /** Tiles named by the token under the pointer or the focus. */
    onlight: (tiles: ReadonlySet<string>) => void;
    ongoto: (line: number, column: number) => void;
  }

  let { trace, code, stdout, viewLines, seed, tiles, lang, big, folded, onfold, ontoggle, onreseed, busy = false, onview, onposition, onlight, ongoto }: Props = $props();

  const REDUCED = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  /** Time on screen of each kind of event, at speed 1 (ms). */
  const PACE: Record<TraceEvent["type"], number> = { emit: 300, deliver: 460, discard: 560, view: 560, println: 420, close: 180, error: 700 };
  const SPEEDS = [1, 3] as const;
  const EMPTY: ReadonlySet<string> = new Set();

  const plan = $derived<FlowLayout>(layout(trace, code));
  const planned = $derived(trace.events.length === 0);
  const steps = $derived(visibleSteps(trace));
  const tileMap = $derived(new Map(tiles.map((tile) => [tile.tile, tile])));
  const nodeOf = $derived(new Map(plan.nodes.map((n) => [n.id, n])));
  const error = $derived(trace.events.findLast((e) => e.type === "error") ?? null);
  const tileIds = $derived(new Set(tiles.map((tile) => tile.tile)));
  /** Room for the pile at the end of a line nobody reads: the widest value that lands there. */
  const viewWidth = $derived.by(() => {
    let width = plan.width;
    const ends = new Set(plan.nodes.filter((n) => !plan.edges.some((e) => e.from === n.id)).map((n) => n.id));
    for (const e of trace.events) {
      if (e.type !== "emit" || !ends.has(e.node)) continue;
      const n = nodeOf.get(e.node)!;
      width = Math.max(width, n.x + STATION_R + 14 + shapeOf(e.value.data, tileMap).w + 8 + 36);
    }
    return width;
  });

  let replay = new Replay(untrack(() => trace));
  let frame = $state(0);
  let rcEnabled = $state(false);
  const rcAvailable = import.meta.env.VITE_RC_FLOW === "1";
  let observedIndex = $state(-1);
  let tokens = $state.raw<Token[]>([]);
  let viewed = $state.raw<ReadonlyMap<number, number>>(new Map());
  let playing = $state(false);
  let speed = $state<(typeof SPEEDS)[number]>(1);
  let hover = $state<{ token: Token; sample: string; x: number; y: number; above: boolean } | null>(null);
  let band = $state<HTMLElement | null>(null);

  let bandWidth = $state(0);
  let stageHeight = $state(0);
  const twoTracks = $derived(new Set(plan.nodes.map(node => node.y)).size === 2);
  const paired = $derived(!big && !rcEnabled && twoTracks && stageHeight < 140);
  const compact = $derived(paired || (!big && !rcEnabled && bandWidth > 0 && viewWidth * 0.8 > bandWidth - 32));
  const drawing = $derived(compact ? compactLayout(plan, bandWidth - 8, paired) : plan);
  const drawWidth = $derived(compact ? drawing.width : viewWidth);
  const expandLabel = $derived(t(lang, big ? "flowSmaller" : compact ? "flowDetails" : "flowBigger"));

  const current = $derived<TraceEvent | null>(frame > 0 ? (trace.events[steps[frame - 1]!] ?? null) : null);
  const finished = $derived(!planned && frame >= steps.length);

  // Editing can restore a shorter plan. Clear the previous run's tokens before
  // the template looks up their stations and edges in the new graph.
  $effect.pre(() => {
    const next = trace;
    untrack(() => {
      replay = new Replay(next);
      frame = 0;
      tokens = [];
      viewed = new Map();
      hover = null;
      onview(null);
      observedIndex = -1;
      onposition(next, -1);
      playing = next.events.length > 0 && !REDUCED;
    });
  });

  // Folding also finishes a paused replay. Do not leave any output hidden
  // behind controls that are no longer available.
  $effect(() => {
    if (folded && trace.events.length > 0) untrack(() => {
      toEnd();
      hover = null;
      onlight(EMPTY);
    });
  });

  $effect(() => {
    if (!playing) return;
    if (frame >= steps.length) {
      playing = false;
      return;
    }
    const event = trace.events[steps[frame]!]!;
    const timer = setTimeout(advance, frame === 0 ? 200 : PACE[event.type] / speed);
    return () => clearTimeout(timer);
  });

  function advance(): void {
    if (frame >= steps.length) return;
    replay.advanceTo(steps[frame]!);
    frame++;
    tokens = replay.tokens();
    viewed = new Map(replay.views());
    const event = trace.events[steps[frame - 1]!]!;
    onview(event.type === "view" ? event.stdout : null);
    observedIndex = steps[frame - 1]!;
    onposition(trace, observedIndex);
  }

  function toggle(): void {
    if (finished) restart(true);
    else playing = !playing;
  }

  function stepOnce(): void {
    playing = false;
    advance();
  }

  function toEnd(): void {
    playing = false;
    replay.advanceTo(trace.events.length - 1);
    frame = steps.length;
    tokens = replay.tokens();
    viewed = new Map(replay.views());
    onview(null);
    observedIndex = trace.events.length - 1;
    onposition(trace, observedIndex);
  }

  function restart(play: boolean): void {
    replay = new Replay(trace);
    frame = 0;
    tokens = [];
    viewed = new Map();
    onview(null);
    observedIndex = -1;
    onposition(trace, -1);
    playing = play && !REDUCED;
  }

  // -- drawing ---------------------------------------------------------------------

  const shapes = $derived(new Map(tokens.map((tk) => [tk.key, shapeOf(tk.value.data, tileMap)])));
  const shapeFor = (tk: Token): TokenShape => shapes.get(tk.key) ?? shapeOf(tk.value.data, tileMap);
  const positions = $derived(placeTokens(plan, tokens, (tk) => shapeFor(tk).w));
  /** The item the current event is about: drawn with a ring. */
  const focusItem = $derived(!finished && current !== null && "item" in current ? current.item : null);
  /** The station that acted on the current step. */
  const focusNode = $derived.by((): number | null => {
    if (finished || current === null) return null;
    if (current.type === "deliver") return plan.edges.find((e) => e.id === current.edge)?.to ?? null;
    return "node" in current ? current.node : null;
  });
  const binCount = (node: number): number => tokens.filter((tk) => tk.place.kind === "bin" && tk.place.node === node).length;
  const waitCount = (node: number): number => (waits(plan, node) ? tokens.filter((tk) => tk.place.kind === "node" && tk.place.node === node).length : 0);

  function path(points: readonly (readonly [number, number])[]): string {
    return `M${points.map(([x, y]) => `${x} ${y}`).join(" L")}`;
  }

  /** A new token slides out of the station that emitted it. */
  function enter(_el: Element, { from, to }: { from: [number, number]; to: [number, number] }) {
    const duration = REDUCED ? 0 : Math.min(360, PACE.deliver / speed);
    return {
      duration,
      easing: cubicOut,
      css: (u: number) => `transform: translate(${from[0] + (to[0] - from[0]) * u}px, ${from[1] + (to[1] - from[1]) * u}px); opacity: ${Math.min(1, u * 2)}`,
    };
  }

  function originOf(tk: Token): [number, number] {
    const n = nodeOf.get(tk.origin);
    return n === undefined ? [0, 0] : [n.x, n.y];
  }

  function value(tk: Token | null): string {
    return tk === null ? "" : `\`${tk.value.text.length > 40 ? `${tk.value.text.slice(0, 39)}…` : tk.value.text}\``;
  }

  function quoted(text: string): string {
    return `\`${text.length > 40 ? `${text.slice(0, 39)}…` : text}\``;
  }

  /** The sentence under the controls: what the current event did. */
  function describe(event: TraceEvent | null): string {
    if (planned) return t(lang, "flowPlan");
    if (event === null) return t(lang, "flowReady");
    const textOf = (item: number): string => {
      for (const e of trace.events) if (e.type === "emit" && e.item === item) return quoted(e.value.text);
      return "?";
    };
    switch (event.type) {
      case "emit": {
        const n = nodeOf.get(event.node);
        return t(lang, event.parents.length === 0 ? "evEmitSource" : "evEmit", { kind: n?.kind ?? "?", value: quoted(event.value.text) });
      }
      case "deliver": {
        const edge = plan.edges.find((e) => e.id === event.edge);
        const n = edge === undefined ? undefined : nodeOf.get(edge.to);
        const key = n === undefined || !waits(plan, n.id) ? "evDeliver" : gathers(n.kind) ? "evGather" : n.kind === "combine" ? "evKeep" : "evWait";
        return t(lang, key, { kind: n?.kind ?? "?", value: textOf(event.item) });
      }
      case "discard":
        return t(lang, `discard-${event.reason}` as UiKey, { value: textOf(event.item) });
      case "view":
        return t(lang, "evView", { n: event.stdout + 1 });
      case "println":
        return t(lang, "evPrintln", { n: event.stdout + 1 });
      case "error":
        return t(lang, "evError", { msg: event.message });
      case "close":
        return t(lang, "evClose");
    }
  }

  /** Whether the link's station has other outgoing links (a branch, or a channel read twice). */
  function forks(edge: { from: number }): boolean {
    return plan.edges.filter((e) => e.from === edge.from).length > 1;
  }

  function placeText(tk: Token): string {
    const p = tk.place;
    if (p.kind === "edge") {
      const edge = plan.edges.find((e) => e.id === p.edge);
      return t(lang, "placeEdge", { name: edge?.name === null || edge === undefined ? t(lang, "link") : `\`${edge.name}\`` });
    }
    const kind = nodeOf.get(p.node)?.kind ?? "?";
    if (p.kind === "bin") return t(lang, `discard-${p.reason}` as UiKey, { value: value(tk) });
    if (p.kind === "out") return t(lang, "placeOut", { kind });
    if (gathers(kind)) return t(lang, "placeGather", { kind });
    if (kind === "combine") return t(lang, "placeKeep", { kind });
    if (waits(plan, p.node)) {
      const from = plan.edges.find((e) => e.to === p.node && e.port === p.port)?.name ?? null;
      return from === null ? t(lang, "placeWait", { kind }) : t(lang, "placeWaitFrom", { kind, name: from });
    }
    return t(lang, "placeNode", { kind });
  }

  function show(tk: Token, event: Event, sample = ""): void {
    const target = event.currentTarget as Element;
    if (band === null) return;
    const r = target.getBoundingClientRect();
    const b = band.getBoundingClientRect();
    // Below the token, or above it when the detail would pass the band's foot.
    const above = r.bottom - b.top + 250 > b.height;
    hover = { token: tk, sample, x: r.left - b.left + r.width / 2, y: above ? r.top - b.top - 8 : r.bottom - b.top + 8, above };
    // The same rule as the console: a token lights the tiles its text names.
    onlight(new Set(tilesNamed(tk.value.text, tileIds)));
  }

  function hide(): void {
    hover = null;
    onlight(EMPTY);
  }

  /** The station's name for assistive tools: everything it shows (operator, call, lines printed), then where it is (WCAG 2.5.3). */
  function stationName(node: PlacedNode): string {
    const lines = node.kind === "view" ? (viewed.get(node.id) ?? 0) : 0;
    const parts = [node.kind, node.detail, lines > 0 ? t(lang, "flowLines", { n: lines }) : ""].filter((p) => p !== "");
    return t(lang, "flowStation", { name: parts.join(" "), line: node.line });
  }

  function stationKey(event: KeyboardEvent, node: PlacedNode): void {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      ongoto(node.line, node.column);
    }
  }

  const hoverTile = $derived.by(() => {
    if (hover === null) return null;
    const id = tileOf(hover.token.value.data) ?? tilesNamed(hover.token.value.text, tileIds)[0] ?? null;
    return id === null ? null : (tileMap.get(id) ?? null);
  });

  /** A source reading files lights the tiles its pattern selects (the Départ band). */
  function sourceTiles(node: PlacedNode): Set<string> {
    if (node.kind !== "fromPath") return new Set();
    const m = /^'([^']*)'|^"([^"]*)"/.exec(node.detail);
    const glob = m?.[1] ?? m?.[2];
    if (glob === undefined) return new Set();
    let re: RegExp;
    try {
      re = new RegExp(`^${globToRegex(glob, false)}$`);
    } catch {
      return new Set();
    }
    return new Set(tiles.filter((tile) => re.test(`map/tiles/${tile.tile}.json`)).map((tile) => tile.tile));
  }
</script>

<section class="flow" class:big class:folded aria-labelledby="flow-title" bind:this={band} bind:clientWidth={bandWidth} style:--step="{REDUCED ? 0 : Math.round(PACE.deliver / speed * 0.85)}ms">
  <div class="bar">
    <h2 id="flow-title"><button type="button" class="fold-flow" aria-expanded={!folded} aria-controls="flow-body" onclick={onfold}>
      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 1.5 8.5 6 4 10.5" /></svg>
      {t(lang, "flow")}
    </button></h2>
    <p class="meta">
      {#if planned}
        {t(lang, "flowPlan")}
      {:else}
        {t(lang, "flowSeed", { seed })} · {t(lang, "flowStep")} <span class="mono">{frame}/{steps.length}</span>
      {/if}
    </p>
    <div class="tools">
      {#if rcAvailable}
        <button type="button" class="pill quiet" title="FlowRenderer (beta)" aria-pressed={rcEnabled} onclick={() => { rcEnabled = !rcEnabled; onlight(EMPTY); }}>
          {t(lang, "graphView")}
        </button>
      {/if}
      {#if onreseed !== undefined && !planned}
        <button type="button" class="pill quiet reseed" aria-label={t(lang, "flowReseed")} onclick={onreseed} disabled={busy} title={t(lang, "flowReseedTip")}>
          <Icon name="shuffle" size={14} />
          <span>{t(lang, "flowReseed")}</span>
        </button>
      {/if}
      <button type="button" class="pill quiet expand" onclick={ontoggle} aria-pressed={big}
        aria-label={expandLabel} title={expandLabel}>
        <Icon name={big ? "shrink" : "expand"} size={14} />
        <span>{expandLabel}</span>
      </button>
    </div>
  </div>

  <div id="flow-body" hidden={folded}>
  {#if rcAvailable && rcEnabled}
    <div class="stage rc-stage">
      <RcFlowView {trace} {stdout} {viewLines} cursor={observedIndex + 1} {lang} ongoto={ongoto} onfallback={() => { rcEnabled = false; }} />
    </div>
  {:else}
  <div class="stage" class:compact class:paired bind:clientHeight={stageHeight} style:--w={drawWidth} style:--h={drawing.height}>
    <svg viewBox="0 0 {drawWidth} {drawing.height}" role="group" aria-label={t(lang, "flowLabel")}>
      <!-- Links: light act tint, under everything. -->
      {#each drawing.edges as edge (edge.id)}
        <path class="line" d={path(edge.points)} />
      {/each}
      {#if !compact}
      {#each plan.edges as edge (edge.id)}
        {#if edge.name !== null}
          {@const [x0, y0] = edge.points[0]!}
          {@const [x1, y1] = edge.points[1] ?? [x0, y0]}
          {@const [, y2] = edge.points[2] ?? [x1, y1]}
          {#if forks(edge) && y2 !== y1}
            <!-- One of several outputs leaving its lane (a branch): named beside its run. -->
            <text class="edge-name" x={x1 + 8} y={(y1 + y2) / 2 + 4}>{edge.name}</text>
          {:else}
            <text class="edge-name" x={x0 + STATION_R + 8} y={y0 - 17}>{edge.name}</text>
          {/if}
        {/if}
      {/each}

      <!-- The column under a station: what waits there, then what it dropped. -->
      {#each plan.nodes as node (node.id)}
        {@const waiting = waitCount(node.id)}
        {@const dropped = binCount(node.id)}
        {#if waiting + dropped > 0}
          <path class="stub" d="M{node.x} {node.y + STATION_R + 5} V{node.y + COLUMN_TOP + (Math.min(ROWS, waiting + dropped) - 1) * ROW_H}" />
        {/if}
        {#if waiting > 0 || dropped > 0}
          <text class="col-label" x={node.x + 12} y={node.y + STATION_R + 15}>
            {#if waiting > 0}{t(lang, "flowWaiting")} <tspan class="count">{waiting}</tspan>{/if}{#if waiting > 0 && dropped > 0} · {/if}{#if dropped > 0}{t(lang, "flowBin")} <tspan class="count">{dropped}</tspan>{/if}
          </text>
        {/if}
      {/each}

      {/if}

      <!-- Stations: a sign per concept, the call above, a link to the code. -->
      {#each drawing.nodes as node (node.id)}
        {@const fault = error !== null && finished && error.type === "error" && error.line === node.line}
        <g
          class="station"
          class:fault
          class:acting={focusNode === node.id}
          transform="translate({node.x} {node.y})"
          role="button"
          tabindex="0"
          aria-label={stationName(node)}
          onclick={() => ongoto(node.line, node.column)}
          onkeydown={(e) => stationKey(e, node)}
          onpointerenter={() => node.kind === "fromPath" && onlight(sourceTiles(node))}
          onpointerleave={() => node.kind === "fromPath" && onlight(EMPTY)}
          onfocus={() => node.kind === "fromPath" && onlight(sourceTiles(node))}
          onblur={() => node.kind === "fromPath" && onlight(EMPTY)}
        >
          <!-- The trailing space, collapsed on screen, keeps "kind detail" apart in the text that assistive tools read. -->
          <text class="st-name" y={paired ? (node.y < drawing.height / 2 ? -14 : 21) : compact ? -20 : -STATION_R - 26} text-anchor="middle"
            textLength={compact && node.kind.length > 8 ? 60 : undefined} lengthAdjust="spacingAndGlyphs">{node.kind}{" "}</text>
          {#if !compact && node.detail !== ""}
            <text class="st-detail" y={-STATION_R - 10} text-anchor="middle">{node.detail}</text>
          {/if}
          <circle class="ring" r={paired ? 10 : compact ? 13 : STATION_R} />
          {#if node.kind === "of" || node.kind === "fromPath" || node.kind === "fromList" || node.kind === "fromFilePairs"}
            <path class="sign" d="M0 7V-6M-5 -1L0 -6L5 -1" />
          {:else if node.kind === "SIEVE"}
            <path class="sign" d="M-9 -5H9L4 2H-4ZM-4 6h.1M0 6h.1M4 6h.1" />
          {:else if node.kind === "filter"}
            <path class="sign fill" d="M-8 -5.5H8L0 7Z" />
          {:else if node.kind === "map"}
            <circle class="sign" cx="-6.5" cy="0" r="3.3" />
            <path class="sign thin" d="M-1.6 -2.6L0.8 0L-1.6 2.6" />
            <rect class="sign fill" x="3" y="-3.6" width="7.2" height="7.2" rx="1" />
          {:else if node.kind === "view"}
            <path class="sign" d="M-9 0Q0 -9 9 0Q0 9 -9 0Z" />
            <circle class="sign fill" r="2.6" />
          {:else if node.kind === "splitCsv"}
            <path class="sign" d="M-7 -5H7M-7 0H7M-7 5H7" />
          {:else if node.kind === "mix"}
            <path class="sign" d="M-8 -6L0 0L-8 6M0 0H8" />
          {:else if node.kind === "branch"}
            <path class="sign" d="M-9 0H-2L7 -6.5M-2 0L7 6.5" />
          {:else if node.kind === "groupTuple"}
            <path class="sign" d="M-6 -3V7.5M0 -3V7.5M6 -3V7.5" />
            <path class="sign thin" d="M-8.5 -3.5V-7.5H8.5V-3.5" />
          {:else if node.kind === "combine"}
            <rect class="sign" x="-7" y="-7" width="14" height="14" rx="1.5" />
            <path class="sign thin" d="M0 -7V7M-7 0H7" />
          {:else if node.kind === "collect" || node.kind === "toList"}
            <path class="sign" d="M-9 -5.5V6.5H9V-5.5" />
            <circle class="sign fill" cx="-4" cy="2" r="1.8" />
            <circle class="sign fill" cx="0" cy="-1.5" r="1.8" />
            <circle class="sign fill" cx="4" cy="2" r="1.8" />
          {:else if node.kind === "join"}
            <circle class="sign" cx="-4" r="6" />
            <circle class="sign" cx="4" r="6" />
          {:else}
            <circle class="sign fill" r="3" />
          {/if}
          {#if !compact && node.kind === "view" && (viewed.get(node.id) ?? 0) > 0}
            <text class="st-count" y={STATION_R + 18} text-anchor="middle">{t(lang, "flowLines", { n: viewed.get(node.id) ?? 0 })}</text>
          {/if}
        </g>
      {/each}

      {#if compact}
        {#each tokenGroups(drawing, tokens) as { token, count, x, y } (token.key)}
          {@const sample = count > 1 ? t(lang, "flowGroup", { n: count }) + " " : ""}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <g class="token" class:binned={token.place.kind === "bin"} transform="translate({x} {y})"
            role="img" tabindex="0" aria-label="{sample}{token.value.text}, {placeText(token).replaceAll('`', '')}"
            onpointerenter={(e) => show(token, e, sample)} onpointerleave={hide}
            onfocus={(e) => show(token, e, sample)} onblur={hide}>
            <circle class="tk" style:--tint="var(--paper)" r={count > 99 ? 13 : 10} />
            <text class="tk-text" y="4" text-anchor="middle">{count}</text>
          </g>
        {/each}
      {:else}
      <!-- Tokens: copies of the values, moving between stations. -->
      {#each positions.placed as { token, x, y } (token.key)}
        {@const shape = shapeFor(token)}
        {@const binned = token.place.kind === "bin"}
        <!-- Focusable so that the keyboard, like the pointer, reads a token's value. -->
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <g
          class="token"
          class:binned
          class:now={focusItem === token.item}
          style:transform="translate({x}px, {y}px)"
          in:enter={{ from: originOf(token), to: [x, y] }}
          out:fade={{ duration: REDUCED ? 0 : 140 }}
          tabindex="0"
          role="img"
          aria-label="{token.value.text}, {placeText(token).replaceAll('`', '')}"
          onpointerenter={(e) => show(token, e)}
          onpointerleave={hide}
          onfocus={(e) => show(token, e)}
          onblur={hide}
        >
          {@render body(shape)}
        </g>
      {/each}
      {#each positions.overflow as o (`${o.x},${o.y}`)}
        <text class="more" x={o.x} y={o.y + 4}>+{o.count}</text>
      {/each}
      {/if}
    </svg>

  </div>

  {/if}

  {#if !rcEnabled && hover !== null}
    <div class="pop" class:above={hover.above} style:left="{hover.x}px" style:top="{hover.y}px" aria-hidden="true">
      <p class="pop-value">{hover.sample}{hover.token.value.text}</p>
      <p class="pop-place"><Rich text={placeText(hover.token)} /></p>
      {#if hoverTile !== null}
        <div class="pop-tile"><TileDetail tile={hoverTile} {lang} /></div>
      {/if}
    </div>
  {/if}

  {#if !planned}
    <div class="controls">
      <div class="buttons">
        <button type="button" class="ic" onclick={toggle} aria-label={playing ? t(lang, "flowPause") : finished ? t(lang, "flowReplay") : t(lang, "flowPlay")}>
          <Icon name={playing ? "pause" : finished ? "reset" : "play"} />
        </button>
        <button type="button" class="ic" onclick={stepOnce} disabled={finished} aria-label={t(lang, "flowNext")}><Icon name="step" /></button>
        <button type="button" class="ic" onclick={toEnd} disabled={finished} aria-label={t(lang, "flowEnd")}><Icon name="end" /></button>
        <button type="button" class="ic" onclick={() => restart(!REDUCED)} disabled={frame === 0} aria-label={t(lang, "flowReplay")}><Icon name="reset" /></button>
        <button
          type="button"
          class="speed"
          onclick={() => (speed = speed === 1 ? 3 : 1)}
          aria-label="{t(lang, 'flowSpeed')} ×{speed}"
        >×{speed}</button>
      </div>
      <p class="caption" class:fault={current?.type === "error"} aria-live={playing ? "off" : "polite"}>
        {#if finished && current?.type !== "error" && !trace.truncated}
          {t(lang, "flowDone")}
        {:else}
          <Rich text={describe(current)} />
        {/if}
        {#if trace.truncated}<span class="trunc">{t(lang, "flowTruncated", { n: trace.events.length })}</span>{/if}
      </p>
    </div>
  {/if}
  </div>
</section>

{#snippet bar(tile: Tile, x: number, bw: number)}
  <!-- The pollution bar, at the pixel: a recessed track, then each load with its still pattern and a light top edge. -->
  {@const x0 = Math.round(x)}
  {@const w = Math.round(bw)}
  <rect x={x0} y={BAR_Y} width={w} height={BAR_H} fill="rgb(27 35 48 / 0.1)" />
  <rect x={x0} y={BAR_Y} width={w} height="1" fill="rgb(27 35 48 / 0.18)" />
  {#each barSegments(entries(tile), w, BAR_FULL) as seg (seg.key)}
    <rect x={x0 + seg.x} y={BAR_Y} width={seg.w} height={BAR_H} fill={pollutantFill(seg.key)} />
    <rect x={x0 + seg.x} y={BAR_Y} width={seg.w} height="1" fill="rgb(255 255 255 / 0.5)" />
  {/each}
{/snippet}

{#snippet lip(x0: number, x1: number)}
  <!-- The 16-bit relief: a light band under the top edge, a dark one over the bottom edge. -->
  {#if x1 > x0}
    <rect class="lip-hi" x={x0} y={-TOKEN_H / 2 + 1} width={x1 - x0} height="2" />
    <rect class="lip-lo" x={x0} y={TOKEN_H / 2 - 3} width={x1 - x0} height="2" />
  {/if}
{/snippet}

{#snippet body(shape: TokenShape)}
  {@const h = TOKEN_H}
  {@const top = -h / 2}
  {#if shape.kind === "tile"}
    {@const seg = shape.segments[0]!}
    <path class="tk" d={steppedRect(-shape.w / 2, top, shape.w, h)} style:--tint={seg.terrain === null ? "var(--paper)" : `var(--t-${seg.terrain})`} />
    {@render lip(-shape.w / 2 + 3, shape.w / 2 - 3)}
    <text class="tk-text" y="1.5" text-anchor="middle">{seg.text}</text>
    {#if seg.tile !== null}{@render bar(seg.tile, -(shape.w - 12) / 2, shape.w - 12)}{/if}
  {:else if shape.kind === "tuple"}
    {@const starts = shape.segments.map((_, i) => shape.segments.slice(0, i).reduce((a, s) => a + s.w + 3, 0))}
    {#each shape.segments as seg, i (i)}
      {@const x = -shape.w / 2 + starts[i]!}
      {#if i > 0}<path class="hook" d="M{x - 4} 0H{x + 1}" />{/if}
      {#if seg.tile !== null}
        <!-- The reading itself: a document with its terrain tint and its pollution bar. -->
        <path class="tk" d={docPath(x, top, seg.w, h)} style:--tint="var(--t-{seg.terrain})" />
        <path class="fold" d="M{x + seg.w - 6} {top}V{top + 6}H{x + seg.w}" />
        {@render lip(x + 1, x + seg.w - 7)}
        <text class="tk-text" x={x + seg.w / 2} y="1.5" text-anchor="middle">{seg.text}</text>
        {@render bar(seg.tile, x + 5, seg.w - 10)}
      {:else if seg.card}
        <!-- A card (meta map): the label with its punched hole, as on its own. -->
        <path class="tk" d={cardPath(x, top, seg.w, h)} style:--tint={seg.terrain === null ? "var(--paper)" : `var(--t-${seg.terrain})`} />
        {@render lip(x + 7, x + seg.w - 3)}
        <rect class="hole" x={x + 5} y="-2" width="4" height="4" />
        <text class="tk-text" x={x + seg.w / 2 + 4} y="3.5" text-anchor="middle">{seg.text}</text>
      {:else}
        <path class="tk" d={steppedRect(x, top, seg.w, h)} style:--tint={seg.terrain === null ? "var(--paper)" : `var(--t-${seg.terrain})`} />
        {@render lip(x + 3, x + seg.w - 3)}
        <text class="tk-text" x={x + seg.w / 2} y="3.5" text-anchor="middle">{seg.text}</text>
      {/if}
    {/each}
  {:else if shape.kind === "record"}
    <!-- A card: a label with its punched hole. -->
    {@const tint = shape.segments[0]!.terrain}
    <path class="tk" d={cardPath(-shape.w / 2, top, shape.w, h)} style:--tint={tint === null ? "var(--paper)" : `var(--t-${tint})`} />
    {@render lip(-shape.w / 2 + 7, shape.w / 2 - 3)}
    <rect class="hole" x={-shape.w / 2 + 5} y="-2" width="4" height="4" />
    <text class="tk-text" x="4" y="3.5" text-anchor="middle">{shape.segments[0]!.text}</text>
  {:else if shape.kind === "doc"}
    <path class="tk" d={docPath(-shape.w / 2, top, shape.w, h, 7)} style:--tint="var(--paper)" />
    <path class="fold" d="M{shape.w / 2 - 7} {top}V{top + 7}H{shape.w / 2}" />
    {@render lip(-shape.w / 2 + 1, shape.w / 2 - 8)}
    <text class="tk-text" x="-2" y="3.5" text-anchor="middle">{shape.segments[0]!.text}</text>
  {:else}
    <path class="tk" d={steppedRect(-shape.w / 2, top, shape.w, h, ROUND)} style:--tint="var(--paper)" />
    {@render lip(-shape.w / 2 + 7, shape.w / 2 - 7)}
    <text class="tk-text" y="3.5" text-anchor="middle">{shape.segments[0]!.text}</text>
  {/if}
{/snippet}

<style>
  .flow {
    container-type: inline-size;
    position: relative;
    display: grid;
    grid-template-rows: auto minmax(0, 1fr) auto;
    min-height: 0;
    background: var(--paper);
  }

  #flow-body:not([hidden]) { display: contents; }
  .folded .tools { display: none; }
  .folded .bar { padding-block: 0; height: 36px; }
  .fold-flow {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 4px;
    background: none;
    border: 0;
    font: inherit;
    color: inherit;
    cursor: pointer;
  }
  .fold-flow:hover { color: var(--act); }
  .fold-flow[aria-expanded="true"] svg { transform: rotate(90deg); }

  .bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 12px 0;
  }

  h2 {
    font-size: 14px;
    font-weight: 600;
  }

  .meta {
    flex: 1;
    min-width: 0;
    font-size: 13px;
    color: var(--mute);
  }

  .mono {
    font-family: var(--font-code);
  }

  /* Keep the actions in one row so the diagram has room on a laptop. */
  .tools .pill { border-radius: 5px; }
  .tools .pill[aria-pressed="true"] { color: var(--act); background: var(--act-wash); border-color: var(--act); }
  .tools {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    flex: none;
    max-width: 100%;
    margin-left: auto;
    align-self: center;
  }

  /* Fit the graph to the visible band. Keep the renderer’s detail rows below it
     in the same scroll area, including at the minimum desktop height. */
  .stage.rc-stage {
    display: block;
    container-type: size;
    padding: 0;
  }

  .rc-stage :global(.flow-panel) {
    min-height: 0;
    height: auto;
  }

  .rc-stage :global(.flow-view) {
    order: -1;
    flex: none;
    min-height: 0;
    height: max(72px, 100cqh - 126px);
  }

  @container (max-height: 220px) {
    .rc-stage :global(.flow-view) { height: max(72px, 100cqh); }
    .rc-stage :global(.svelte-flow__controls) { margin: 0; }
    .rc-stage :global(.svelte-flow__controls-button) { width: 24px; height: 24px; }
  }

  .tools .pill {
    padding-inline: 10px;
  }

  @container (max-width: 640px) {
    .tools .reseed, .tools .expand {
      width: 34px;
      padding: 0;
      justify-content: center;
    }

    .reseed span, .expand span {
      display: none;
    }

    .tools {
      gap: 4px;
    }
  }

  @media (max-height: 710px) {
    .bar { padding-top: 2px; }
    .meta { line-height: 16px; }
    .flow .buttons { padding: 1px; }
    .flow .controls { padding-block: 2px; }
  }

  .stage {
    position: relative;
    display: grid;
    place-items: safe center;
    min-height: 0;
    background: var(--flow-grid);
    padding: 4px clamp(4px, 100cqi - 440px, 16px);
    overflow: auto;
  }

  /*
   * Fit the band's width, never above full size nor below 80 %: past that,
   * the stage scrolls. The height follows; the room under the last lane is
   * mostly empty, so it may scroll rather than shrink the text.
   */
  svg {
    width: 100%;
    height: auto;
    max-width: calc(var(--w) * 1px);
    min-width: calc(var(--w) * 0.8px);
    overflow: visible;
  }

  .stage.compact {
    padding: 2px 4px;
    grid-template-columns: minmax(0, 1fr);
  }

  .compact svg { min-width: 0; }
  .paired .sign { transform: scale(0.8); }
  .paired .ring { stroke-width: 2; }
  .compact .st-name, .compact .tk-text { font-size: 12px; }
  .compact .line { stroke-width: 3; }
  .compact .token.binned { opacity: 1; }

  .line {
    fill: none;
    stroke: var(--channel);
    stroke-width: 5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  /* A paper halo keeps every label readable where a link crosses it. */
  .edge-name,
  .col-label,
  .st-name,
  .st-detail,
  .st-count,
  .more {
    paint-order: stroke;
    stroke: var(--paper);
    stroke-width: 4px;
    stroke-linejoin: round;
  }

  .edge-name {
    font: 500 11px var(--font-code);
    fill: var(--ink2);
  }

  .col-label {
    font: 12px var(--font-ui);
    fill: var(--mute);
  }

  .col-label .count {
    font-family: var(--font-code);
    fill: var(--ink2);
  }

  .stub {
    stroke: var(--mute);
    stroke-opacity: 0.55;
    stroke-width: 2;
    stroke-dasharray: 2 5;
    stroke-linecap: round;
  }

  .station {
    cursor: pointer;
    outline: none;
  }

  .ring {
    fill: var(--ink);
    stroke: var(--ink);
    stroke-width: 2.75;
    transition: stroke 0.2s;
  }

  .station:hover .ring {
    fill: var(--act);
  }

  .station:focus-visible .ring {
    stroke: var(--act);
    stroke-width: 4;
  }

  .station.acting .ring {
    fill: var(--act);
    stroke: var(--act);
    stroke-width: 3.5;
  }

  .sign.thin {
    stroke-width: 1.8;
  }

  .station.fault .ring {
    stroke: var(--fault);
    stroke-width: 3.5;
    fill: var(--fault);
  }

  .sign {
    fill: none;
    stroke: var(--paper);
    stroke-width: 2.3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sign.fill {
    fill: var(--paper);
    stroke: none;
  }

  .st-name {
    font: 600 13px var(--font-code);
    fill: var(--ink);
  }

  .st-detail {
    font: 11px var(--font-code);
    fill: var(--ink2);
  }

  .st-count {
    font: 11px var(--font-code);
    fill: var(--mute);
  }

  .token {
    transition: transform var(--step) var(--ease-out);
    outline: none;
  }

  .tk {
    fill: var(--tint);
    stroke: var(--ink);
    stroke-width: 2;
    stroke-linejoin: miter;
    transition:
      stroke 0.2s,
      stroke-width 0.2s;
  }

  .tk-text {
    font: 600 10.5px var(--font-code);
    fill: var(--ink);
    pointer-events: none;
  }

  .hook {
    stroke: var(--ink);
    stroke-width: 1.6;
  }

  .hole {
    fill: var(--ground);
    stroke: var(--ink);
    stroke-width: 1;
  }

  .lip-hi {
    fill: rgb(255 255 255 / 0.55);
    pointer-events: none;
  }

  .lip-lo {
    fill: rgb(27 35 48 / 0.14);
    pointer-events: none;
  }

  .fold {
    fill: none;
    stroke: var(--ink);
    stroke-width: 1.5;
  }

  .token.now .tk {
    stroke: var(--act);
    stroke-width: 3;
  }

  .token:focus-visible .tk {
    stroke: var(--act);
    stroke-width: 3.5;
  }

  .token.binned {
    opacity: 0.55;
  }

  .token.binned .tk {
    stroke-dasharray: 3 2;
  }

  .more {
    font: 600 11px var(--font-code);
    fill: var(--ink2);
  }

  .pop {
    position: absolute;
    z-index: 5;
    transform: translateX(-50%);
    width: max-content;
    max-width: 280px;
    padding: 10px 12px;
    border: 1px solid var(--hair);
    border-radius: var(--radius);
    background: var(--paper);
    box-shadow: var(--shadow-pop);
    font-size: 13px;
    pointer-events: none;
  }

  .pop.above {
    transform: translate(-50%, -100%);
  }

  .pop-value {
    font: 12px/1.45 var(--font-code);
    overflow-wrap: anywhere;
  }

  .pop-place {
    margin-top: 4px;
    color: var(--ink2);
    font-size: 13px;
  }

  .pop-place :global(code) {
    font-size: 0.92em;
  }

  .pop-tile {
    margin-top: 8px;
    padding-top: 8px;
    border-top: 1px solid var(--hair2);
  }

  .controls {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 4px 12px 6px;
  }

  .buttons {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 4px;
    border-radius: var(--radius-pill);
    background: var(--wash);
    border: 1px solid var(--hair2);
  }

  .ic,
  .speed {
    display: grid;
    place-items: center;
    height: 32px;
    min-width: 32px;
    border: 0;
    border-radius: var(--radius-pill);
    background: none;
    color: var(--ink);
    cursor: pointer;
  }

  .speed {
    padding: 0 8px;
    font: 600 12px var(--font-code);
  }

  .ic:hover:not(:disabled),
  .speed:hover {
    background: var(--hair2);
  }

  .ic:disabled {
    color: color-mix(in srgb, var(--mute) 55%, var(--paper));
    cursor: default;
  }

  .ic:focus-visible,
  .speed:focus-visible {
    outline: 3px solid var(--act);
    outline-offset: 1px;
  }

  .caption {
    max-height: 3.2em;
    overflow-y: auto;
    flex: 1;
    min-width: 0;
    font-size: 14px;
    color: var(--ink2);
  }

  .caption :global(code) {
    padding: 1px 4px;
    border-radius: 4px;
    background: var(--wash);
    border: 1px solid var(--hair2);
    font-size: 0.86em;
    color: var(--ink);
  }

  .caption.fault {
    color: var(--fault);
  }

  .trunc {
    display: block;
    font-size: 12px;
    color: var(--mute);
  }

  @media (prefers-reduced-motion: reduce) {
    .token {
      transition: none;
    }
  }
</style>
