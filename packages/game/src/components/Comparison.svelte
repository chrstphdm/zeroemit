<script lang="ts">
  import type { Lang } from "../lib/i18n.js";
  import type { Score } from "../lib/competition.js";
  import { references } from "../lib/reference-scores.js";

  let { lang, levelId, score, compost }: {
    lang: Lang;
    levelId: string;
    score: Score;
    compost: number | null;
  } = $props();

  let open = $state(false);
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

  function scale(axis: keyof Score, value: number) {
    const maximum = axis === "depollution" ? 100 : Math.max(...rows.map(row => row[axis]));
    return maximum === 0 ? 0 : 100 * value / maximum;
  }
</script>

{#if references[levelId]}
  <details class="comparison" bind:open>
    <summary>
      <span>{lang === "fr" ? "Bilan de la tournée" : "Route report"}</span>
      <span class="action">{lang === "fr" ? (open ? "Replier" : "Comparer") : (open ? "Collapse" : "Compare")}</span>
    </summary>
    <table aria-label={lang === "fr" ? "Ton essai et trois stratégies de référence" : "Your run and three reference strategies"}>
      <thead>
        <tr>
          <th scope="col">{lang === "fr" ? "Stratégie" : "Strategy"}</th>
          {#each axes as axis}
            <th scope="col">{axis[lang]} <span>{axis.unit[lang]}</span></th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row, index}
          <tr class:player={index === 0}>
            <th scope="row">{routes[index]}</th>
            {#each axes as axis}
              <td>
                {numbers.format(row[axis.key])}
                <span class="track" aria-hidden="true">
                  <span class="bar" style:width={scale(axis.key, row[axis.key]) + "%"}></span>
                </span>
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
    {#if valley}
      <p class="compost">
        {lang === "fr" ? "Compost produit" : "Compost produced"}
        <strong>{numbers.format(compost ?? 0)}</strong> {lang === "fr" ? "unités" : "units"}
      </p>
    {/if}
    <p>{lang === "fr"
      ? "La simulation utilise 4 CPU. Chaque tâche dure une seconde."
      : "The simulation uses 4 CPU cores. Each task takes one second."}</p>
  </details>
{/if}

<style>
  .comparison {
    grid-column: 1 / -1;
    min-width: 0;
    color: var(--treated-deep);
    border-top: 1px solid currentColor;
  }

  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 40px;
    list-style: none;
    cursor: pointer;
    font-weight: 600;
    font-size: 14px;
  }

  summary::-webkit-details-marker {
    display: none;
  }

  .action {
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  summary:hover .action {
    text-decoration-thickness: 2px;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    color: var(--ink);
    font-size: 13px;
    line-height: 1.25;
  }

  th {
    text-align: left;
    font-weight: 500;
  }

  thead th {
    vertical-align: bottom;
    padding-bottom: 6px;
    color: var(--ink2);
    font-size: 12px;
  }

  thead th:not(:first-child) {
    width: 19%;
    text-align: right;
  }

  thead span {
    display: block;
    font-weight: 400;
  }

  td {
    padding: 6px 0 6px 8px;
    text-align: right;
    font-family: var(--font-code);
  }

  .player {
    border-block: 1px solid var(--hair);
    color: var(--treated-deep);
  }

  .player > * {
    font-weight: 600;
  }

  .track, .bar {
    display: block;
    height: 4px;
  }

  .track {
    margin-top: 3px;
    background: var(--hair);
  }

  .bar {
    background: var(--ink2);
  }

  .player .bar {
    background: var(--treated-deep);
  }

  p {
    margin-top: 8px;
    color: var(--ink2);
    font-size: 13px;
    line-height: 1.4;
  }

  .compost {
    color: var(--ink);
    font-size: 14px;
  }

  strong {
    margin-left: 4px;
    font-family: var(--font-code);
  }
</style>
