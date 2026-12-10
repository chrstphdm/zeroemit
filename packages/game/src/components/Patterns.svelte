<script lang="ts" module>
  import type { Pollutant } from "@zeroemit/levels";

  /** Fill of a pollutant: its colour and its pattern, so colour is never the only signal. */
  export function pollutantFill(p: Pollutant): string {
    return `url(#pat-${p})`;
  }
</script>

<!--
  One pattern per pollutant (docs/12-ecran-de-jeu.md, section 6):
  oil solid, metals diagonal hatch, plastics dots, solvents horizontal
  stripes, forever cross-hatch. Defined once for the whole page.
-->
<svg width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">
  <defs>
    <pattern id="pat-oil" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="4" fill="var(--p-oil)" />
    </pattern>
    <pattern id="pat-metals" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="5" height="5" fill="#cbb7dd" />
      <rect width="2.6" height="5" fill="var(--p-metals)" />
    </pattern>
    <pattern id="pat-plastics" width="5" height="5" patternUnits="userSpaceOnUse">
      <rect width="5" height="5" fill="#bcd3ec" />
      <circle cx="2.5" cy="2.5" r="1.7" fill="var(--p-plastics)" />
    </pattern>
    <pattern id="pat-solvents" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="4" fill="#f6e3a4" />
      <rect width="4" height="2" fill="var(--p-solvents)" />
    </pattern>
    <pattern id="pat-forever" width="5" height="5" patternUnits="userSpaceOnUse">
      <rect width="5" height="5" fill="#eebdb8" />
      <path d="M0 0L5 5M5 0L0 5" stroke="var(--p-forever)" stroke-width="1.6" />
    </pattern>
  </defs>
</svg>
