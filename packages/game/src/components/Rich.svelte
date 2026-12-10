<script lang="ts">
  import { inlineCode } from "../lib/text.js";

  /** A level text with its `code` spans. */
  let { text }: { text: string } = $props();
</script>

{#each inlineCode(text) as p, i (i)}{#if p.code}<code>{p.text}</code>{:else}{p.text}{/if}{/each}
