<script lang="ts">
  import type { Lang } from "../lib/i18n.js";
  import board from "../../browser/fixtures/weekly.json";

  let { lang }: { lang: Lang } = $props();
  const metrics = [
    { key: "depollution", fr: "Dépollution", en: "Cleanup", unit: ["%", "%"] },
    { key: "wallTime", fr: "Durée simulée", en: "Simulated time", unit: ["s", "s"] },
    { key: "cost", fr: "Coût", en: "Cost", unit: ["crédits", "credits"] },
    { key: "residue", fr: "Résidus", en: "Waste", unit: ["unités", "units"] },
  ] as const;
  let axis = $state<keyof typeof board.rankings>("depollution");
  const unit = $derived(metrics.find(item => item.key === axis)!.unit[lang === "fr" ? 0 : 1]);
  const date = $derived(new Intl.DateTimeFormat(lang, { dateStyle: "long", timeZone: "UTC" }).format(new Date(board.week)));
  const numbers = $derived(new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }));
</script>

<section class="podium" aria-label={lang === "fr" ? "Classement de la semaine" : "Weekly rankings"}>
  <p class="week">{lang === "fr" ? "Essai local · Semaine du" : "Local rehearsal · Week of"} {date}</p>
  <p>{lang === "fr"
    ? "Moyennes de trois équipes fictives sur trois autres cartes."
    : "Averages for three fictional teams on three other maps."}</p>
  <label>
    {lang === "fr" ? "Classer par" : "Rank by"}
    <select bind:value={axis}>
      {#each metrics as metric}
        <option value={metric.key}>{metric[lang]}</option>
      {/each}
    </select>
  </label>
  <ol aria-live="polite" aria-atomic="true">
    {#each board.rankings[axis].slice(0, 3) as row}
      <li><div><span>{row.login}</span><strong>{numbers.format(row.value)} {unit}</strong></div></li>
    {/each}
  </ol>
  <p>{lang === "fr"
    ? "Aucun envoi. Sur GitHub, ton code et ton pseudonyme seraient publics."
    : "Nothing is sent. On GitHub, your code and username would be public."}</p>
</section>

<style>
  .podium {
    margin-top: 12px;
    border-top: 1px solid var(--hair);
    padding-top: 10px;
    color: var(--ink);
    font-size: 14px;
    line-height: 1.4;
  }
  p { color: var(--ink2); font-size: 13px; margin: 4px 0; }
  .week { color: var(--ink); font-size: 14px; font-weight: 600; }
  label, li div { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  label { margin-top: 10px; font-weight: 500; }
  select {
    color: var(--ink);
    background: var(--paper);
    font: inherit;
    padding: 4px 6px;
    border: 1px solid var(--ink2);
    border-radius: var(--radius);
  }
  ol { list-style: decimal; margin: 6px 0 8px; padding-inline-start: 22px; }
  li { padding: 4px 0; }
  li + li { border-top: 1px solid var(--hair); }
  span { overflow-wrap: anywhere; }
  strong { font: 600 13px var(--font-code); white-space: nowrap; }
</style>
