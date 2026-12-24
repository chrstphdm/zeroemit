<script lang="ts" module>
  /** Authored icons: one 16px grid, 1.75 stroke, round caps. */
  export type IconName = "search" | "check" | "cross" | "play" | "lock" | "wrap" | "reset" | "hint" | "arrow" | "dot" | "pause" | "step" | "end" | "expand" | "shrink" | "shuffle" | "download" | "upload";
</script>

<script lang="ts">
  let { name, size = 16 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false" class="icon">
  {#if name === "search"}
    <circle cx="6.6" cy="6.6" r="4.8" fill="none" stroke="currentColor" stroke-width="1.75" />
    <path d="M10 10l4.3 4.3" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
  {:else if name === "check"}
    <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "cross"}
    <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
  {:else if name === "play"}
    <path d="M5 3.2v9.6L12.6 8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
  {:else if name === "lock"}
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.75" />
    <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" stroke-width="1.75" />
  {:else if name === "wrap"}
    <path d="M2 3h12M2 7h9a3 3 0 0 1 0 6H8m2-2-2 2 2 2M2 11h3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "reset"}
    <path d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
    <path d="M4.2 1.8v3h3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "hint"}
    <path d="M5.4 10.6a4.2 4.2 0 1 1 5.2 0c-.5.4-.8.9-.8 1.5H6.2c0-.6-.3-1.1-.8-1.5z" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" />
    <path d="M6.4 14.2h3.2" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
  {:else if name === "arrow"}
    <path d="M3 8h9.5M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "pause"}
    <path d="M5.5 3.5v9M10.5 3.5v9" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
  {:else if name === "step"}
    <path d="M3.5 3.8v8.4L10 8z" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" />
    <path d="M12.5 3.5v9" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
  {:else if name === "end"}
    <path d="M2.5 4v8L7.5 8zM7.5 4v8l5-4z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round" />
    <path d="M14 3.5v9" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
  {:else if name === "expand"}
    <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "shrink"}
    <path d="M13 7H9V3M3 9h4v4M9 7l4.5-4.5M7 9l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "shuffle"}
    <path d="M2 4.5h2.4c1.2 0 1.9.5 2.6 1.6l2 3.8c.7 1.1 1.4 1.6 2.6 1.6H13.5M2 11.5h2.4c1.2 0 1.9-.5 2.6-1.6l2-3.8c.7-1.1 1.4-1.6 2.6-1.6H13.5" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
    <path d="M11.8 2.6l1.9 1.9-1.9 1.9M11.8 9.6l1.9 1.9-1.9 1.9" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "download"}
    <path d="M8 2.5v8M4.6 7.2L8 10.5l3.4-3.3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M2.5 11v1.5c0 .8.7 1.5 1.5 1.5h8c.8 0 1.5-.7 1.5-1.5V11" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "upload"}
    <path d="M8 10.5v-8M4.6 5.8L8 2.5l3.4 3.3" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M2.5 11v1.5c0 .8.7 1.5 1.5 1.5h8c.8 0 1.5-.7 1.5-1.5V11" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" />
  {:else if name === "dot"}
    <circle cx="8" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.75" />
  {/if}
</svg>

<style>
  .icon {
    flex: none;
    display: block;
  }
</style>
