<script lang="ts">
  import type { Trace } from "@zeroemit/sim";
  import type { Lang } from "@zeroemit/levels";
  import { untrack } from "svelte";
  import { loadRcFlow, type RcFlowModule, type RcSession } from "../lib/rc-flow-loader.js";

  interface Props {
    trace: Trace;
    stdout: readonly string[] | undefined;
    viewLines: readonly string[] | undefined;
    cursor: number;
    lang: Lang;
    ongoto: (line: number, column: number) => void;
    onfallback: () => void;
  }
  let { trace, stdout, viewLines, cursor, lang, ongoto, onfallback }: Props = $props();
  let renderer = $state.raw<RcFlowModule | null>(null);
  let session = $state.raw<RcSession | null>(null);
  let failure = $state(false);
  let snapshot = $state.raw<unknown>(null);

  $effect(() => {
    const bundle = { trace, ...(stdout === undefined ? {} : { stdout }), ...(viewLines === undefined ? {} : { viewLines }) };
    renderer = null;
    session = null;
    snapshot = null;
    failure = false;
    let cancelled = false;
    loadRcFlow().then(module => {
      if (cancelled) return;
      try {
        const next = module.createReplay(bundle);
        snapshot = next.seek(untrack(() => cursor));
        session = next;
        renderer = module;
      } catch {
        failure = true;
      }
    }, () => { if (!cancelled) failure = true; });
    return () => { cancelled = true; };
  });

  $effect(() => {
    const position = cursor;
    if (session === null) return;
    try {
      snapshot = session.seek(position);
    } catch {
      failure = true;
    }
  });

  function selectNode(id: number): void {
    const node = trace.graph.nodes.find(candidate => candidate.id === id);
    if (node) ongoto(node.line, node.column);
  }
</script>

{#if failure}
  <p role="alert">{lang === "fr" ? "Visualisation expérimentale indisponible." : "Experimental visualisation unavailable."}</p>
  <button type="button" onclick={onfallback}>{lang === "fr" ? "Revenir au graphe SVG" : "Return to SVG graph"}</button>
{:else if renderer && snapshot !== null}
  {@const Graph = renderer.Graph}
  <svelte:boundary>
    <Graph {lang} graph={trace.graph} {snapshot} onNodeSelect={selectNode} animateStep={false} />
    {#snippet failed(_error, _reset)}
      <p role="alert">{lang === "fr" ? "Le graphe est indisponible." : "Graph unavailable."}</p>
      <button type="button" onclick={onfallback}>{lang === "fr" ? "Revenir au graphe SVG" : "Return to SVG graph"}</button>
    {/snippet}
  </svelte:boundary>
{:else}
  <p role="status">{lang === "fr" ? "Chargement du graphe…" : "Loading graph…"}</p>
{/if}
