import type { Component } from "svelte";
export interface RcSession { seek(cursor: number): unknown }
export interface RcFlowModule {
  Graph: Component<{ lang?: "fr" | "en"; graph: unknown; snapshot: unknown; onNodeSelect: (id: number) => void; animateStep: boolean }>;
  createReplay(bundle: unknown): RcSession;
}

/** The experimental build supplies a local module; the standard build never loads it. */
export async function loadRcFlow(): Promise<RcFlowModule> {
  const modules = import.meta.glob<RcFlowModule>("../rc-generated/flow.mjs");
  const load = modules["../rc-generated/flow.mjs"];
  if (!load) throw new Error("RC FlowRenderer module unavailable");
  return load();
}
