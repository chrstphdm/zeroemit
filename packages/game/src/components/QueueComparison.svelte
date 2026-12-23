<script lang="ts">
  import type { Lang } from "../lib/i18n.js";
  import { bridgeProfiles } from "../lib/reference-scores.js";
  import ComparisonTable from "./ComparisonTable.svelte";

  let { lang, peak, seconds, coreSeconds }: {
    lang: Lang;
    peak: number;
    seconds: number;
    coreSeconds: number;
  } = $props();

  const fr = $derived(lang === "fr");
  const rows = $derived([{ peak, seconds, coreSeconds }, ...bridgeProfiles]);
  const labels = $derived([fr ? "Ton essai" : "Your run", ...bridgeProfiles.map(row => row.name)]);
  const columns = $derived([
    { label: fr ? "Pic" : "Peak", unit: fr ? "tâches" : "tasks", values: rows.map(row => row.peak) },
    { label: fr ? "Durée" : "Time", unit: "s", values: rows.map(row => row.seconds) },
    { label: fr ? "Coût" : "Cost", unit: fr ? "s-cœur" : "core-s", values: rows.map(row => row.coreSeconds) },
  ]);
</script>

<ComparisonTable {lang} {columns} {labels}
  title={fr ? "Profils simulés" : "Simulated profiles"}
  caption={fr ? "Ton essai et trois profils sur les six relevés" : "Your run and three profiles on the same six readings"}
  heading={fr ? "Profil" : "Profile"}>
  <p>{fr
    ? "Solo et relay réservent un cœur par tâche. Duo en réserve deux. Chaque tentative est comptée, même en cas d’échec."
    : "Solo and relay reserve one core per task. Duo reserves two. Every attempt counts, even if it fails."}</p>
</ComparisonTable>
