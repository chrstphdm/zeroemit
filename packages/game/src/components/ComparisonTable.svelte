<script lang="ts">
  import type { Snippet } from "svelte";
  import type { Lang } from "../lib/i18n.js";

  let { lang, title, caption, heading, labels, columns, children }: {
    lang: Lang;
    title: string;
    caption: string;
    heading: string;
    labels: string[];
    columns: { label: string; unit: string; values: number[]; maximum?: number }[];
    children: Snippet;
  } = $props();

  let open = $state(false);
  const numbers = $derived(new Intl.NumberFormat(lang, { maximumFractionDigits: 1 }));
  const scales = $derived(columns.map(column => column.maximum ?? Math.max(1, ...column.values)));
</script>

<details class="comparison" bind:open>
  <summary>
    <span>{title}</span>
    <span class="action">{lang === "fr" ? (open ? "Replier" : "Comparer") : (open ? "Collapse" : "Compare")}</span>
  </summary>
  <table aria-label={caption}>
    <thead>
      <tr>
        <th scope="col">{heading}</th>
        {#each columns as column}
          <th scope="col">{column.label} <span>{column.unit}</span></th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each labels as label, index}
        <tr class:player={index === 0}>
          <th scope="row">{label}</th>
          {#each columns as column, axis}
            {@const value = column.values[index]!}
            <td>
              {numbers.format(value)}
              <span class="track" aria-hidden="true">
                <span class="bar" style:width={100 * value / scales[axis]! + "%"}></span>
              </span>
            </td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
  {@render children()}
</details>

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
    margin-top: 6px;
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
    font-size: 13px;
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

  .comparison > :global(p) {
    margin-top: 8px;
    color: var(--ink2);
    font-size: 13px;
    line-height: 1.4;
  }

</style>
