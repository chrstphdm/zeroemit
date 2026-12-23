<script lang="ts">
  import bank from "../art/jetty.png";
  import moored from "../art/moored.png";
  import skimming from "../art/skimming.png";

  let { sailing }: { sailing: boolean } = $props();
</script>

<!-- The full bank extends beyond this crop. Keep the two floats and the mast
     inside it even when the briefing is short and wide. -->
<svg viewBox="128 24 384 92" aria-hidden="true" class:sailing shape-rendering="crispEdges">
  <image id="river-bank" href={bank} width="640" height="164" />
  <!-- Extend the landscape at the edges on ultrawide desktops. -->
  <use href="#river-bank" transform="scale(-1 1)" />
  <use href="#river-bank" transform="translate(1280 0) scale(-1 1)" />
  <image class="drone" href={sailing ? skimming : moored} x="194" y="36" width="128" height="80" />
  <g class="bottle">
    <path fill="#152938" d="M0 0h8v1h4v4H8v1H0z" />
    <path fill="#9bd7d1" d="M1 1h6v1h2v2H7v1H1z" />
    <path fill="#fffbe0" d="M2 1h4v2H2z" />
    <path fill="#fc6921" d="M9 2h3v2H9z" />
  </g>
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: 100%;
    overflow: hidden;
    image-rendering: pixelated;
  }

  .drone, .bottle { transition-property: none; }
  .bottle { transform: translate(400px, 85px); }
  .sailing .drone { transform: translate(89px, -7px); }
  .sailing .bottle { transform: translate(361px, 73px); }

  @media (prefers-reduced-motion: no-preference) {
    .sailing .drone { animation: depart 3.2s linear; }
    .sailing .bottle { animation: collect 3.2s linear; }
  }

  @keyframes depart {
    from { transform: translate(0, 0); }
    16% { transform: translate(6px, -1px); }
    50% { transform: translate(43px, -3px); }
    83% { transform: translate(78px, -6px); }
    to { transform: translate(89px, -7px); }
  }

  /* Drift with the current until the basket meets the bottle, then lift. */
  @keyframes collect {
    from { transform: translate(400px, 85px); }
    83% { transform: translate(368px, 83px); }
    91% { transform: translate(364px, 81px); }
    to { transform: translate(361px, 73px); }
  }
</style>
