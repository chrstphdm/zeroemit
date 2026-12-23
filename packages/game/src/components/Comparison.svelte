<script lang="ts">
  import ComparisonTable from "./ComparisonTable.svelte";
  import type { Lang } from "../lib/i18n.js";
  import type { Score } from "../lib/competition.js";
  import { references, valleyCompost } from "../lib/reference-scores.js";

  let { lang, levelId, score, compost }: {
    lang: Lang;
    levelId: string;
    score: Score;
    compost: number | null;
  } = $props();

  // Only an explicit local rehearsal imports the synthetic weekly results.
  const rehearsal = import.meta.env.MODE === "rehearsal" && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
    ? () => import("./WeeklyPodium.svelte") : null;

  const axes = [
    { key: "depollution", fr: "Dépollution", en: "Cleanup", unit: { fr: "%", en: "%" } },
    { key: "wallTime", fr: "Durée simulée", en: "Simulated time", unit: { fr: "secondes", en: "seconds" } },
    { key: "cost", fr: "Coût", en: "Cost", unit: { fr: "crédits", en: "credits" } },
    { key: "residue", fr: "Résidus", en: "Waste", unit: { fr: "unités", en: "units" } },
  ] as const;
  const valley = $derived(levelId === "zero-emit-valley");
  // The reference scripts are replayed in this order in the two challenge tests.
  const routes = $derived(lang === "fr"
    ? ["Ton essai", "Digesteur", valley ? "Mixte" : "Séparateur", valley ? "Boudins" : "Boudin"]
    : ["Your run", "Digester", valley ? "Mixed" : "Separator", valley ? "Booms" : "Boom"]);
  const rows = $derived([score, ...(references[levelId] ?? [])]);
  const numbers = $derived(new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }));

  const columns = $derived(axes.map(axis => ({
    label: axis[lang],
    unit: axis.unit[lang],
    values: rows.map(row => row[axis.key]),
    ...(axis.key === "depollution" ? { maximum: 100 } : {}),
  })));
</script>

{#if references[levelId]}
  <ComparisonTable {lang} {columns} labels={routes}
    title={lang === "fr" ? "Bilan de la tournée" : "Route report"}
    caption={lang === "fr" ? "Ton essai et trois stratégies de référence" : "Your run and three reference strategies"}
    heading={lang === "fr" ? "Stratégie" : "Strategy"}>
    {#if valley}
      <p class="compost">
        {lang === "fr" ? "Ton compost" : "Your compost"}
        <strong>{numbers.format(compost ?? 0)}</strong> {lang === "fr" ? "unités" : "units"}<br />
        {valleyCompost.map((amount, index) => routes[index + 1] + " " + numbers.format(amount)).join(" · ")}
      </p>
    {/if}
    <p>{lang === "fr"
      ? "La simulation utilise 4 CPU. Chaque tâche dure une seconde."
      : "The simulation uses 4 CPU cores. Each task takes one second."}</p>
    {#if rehearsal && levelId === "choose-treatment"}
      {#await rehearsal() then podium}
        <podium.default {lang} />
      {/await}
    {/if}
  </ComparisonTable>
{/if}

<style>
  .compost {
    color: var(--ink);
    font-size: 14px;
  }

  strong {
    margin-left: 4px;
    font-family: var(--font-code);
  }
</style>
