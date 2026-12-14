<script lang="ts" module>
  import type { Pollutant } from "@zeroemit/levels";

  /**
   * Pixel pattern of a pollutant (16-bit style, DESIGN.md "Pattern Twin"):
   * a ground colour and a few whole pixels, so colour is never the only
   * signal. `live` is the stepped idle motion of the plot plan; forever
   * pollutants have none, since they do not go away. The ground is the
   * pollutant's token (the BiomeRenderer catalogue colour); the pixels are a
   * dark shade of it, like the outline of the stains on the plot, so each
   * pattern keeps a part at 3:1 against the paper and 3:1 between its two
   * colours (oil: its ground on the paper, an iridescent sheen as pixels).
   */
  export type PixelPattern = { size: number; bg: string; fg: string; px: [number, number][]; live: { values: string; dur: string } | null };

  export const PIXELS: Record<Pollutant, PixelPattern> = {
    oil: { size: 6, bg: "var(--p-oil)", fg: "#7fc8b8", px: [[1, 0], [4, 3]], live: { values: "0 0;0 1;0 2;0 3;0 4;0 5", dur: "1.8s" } },
    metals: { size: 4, bg: "var(--p-metals)", fg: "#4a5670", px: [[0, 0], [1, 0], [0, 1], [3, 1], [2, 2], [3, 2], [1, 3], [2, 3]], live: { values: "0 0;1 0;2 0;3 0", dur: "1.6s" } },
    plastics: { size: 6, bg: "var(--p-plastics)", fg: "#8e2f6c", px: [[1, 1], [2, 1], [1, 2], [2, 2], [4, 4], [5, 4], [4, 5], [5, 5]], live: { values: "0 0;1 0;1 1;0 1", dur: "2.4s" } },
    solvents: { size: 4, bg: "var(--p-solvents)", fg: "#4b1f78", px: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], live: { values: "0 0;0 1;0 2;0 1", dur: "1.6s" } },
    forever: { size: 4, bg: "var(--p-forever)", fg: "#1f7a72", px: [[0, 0], [1, 1], [2, 2], [3, 3], [3, 0], [2, 1], [1, 2], [0, 3]], live: null },
  };

  /** Still fill of a pollutant: its colour and its pixel pattern. */
  export function pollutantFill(p: Pollutant): string {
    return `url(#pxs-${p})`;
  }
</script>

<script lang="ts">
  import { POLLUTANTS } from "@zeroemit/levels";
</script>

<!--
  The still pixel patterns, one per pollutant, defined once for the whole
  page (docs/12-ecran-de-jeu.md, section 6): oil seeping drops, metals
  diagonal steps, plastics pellets, solvents bands, forever crosses. The
  plot plan adds their live twins (`pxl-`, DepartureBand.svelte).
-->
<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">
  <defs>
    {#each POLLUTANTS as p (p)}
      {@const d = PIXELS[p]}
      <pattern id="pxs-{p}" width={d.size} height={d.size} patternUnits="userSpaceOnUse">
        <rect width={d.size} height={d.size} fill={d.bg} />
        {#each d.px as [x, y], k (k)}<rect {x} {y} width="1" height="1" fill={d.fg} />{/each}
      </pattern>
    {/each}
  </defs>
</svg>
