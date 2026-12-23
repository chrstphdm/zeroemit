<script lang="ts">
  import { t, type Lang } from "../lib/i18n.js";

  let { lang, onlang }: { lang: Lang; onlang: (lang: Lang) => void } = $props();
</script>

<div class="langs" role="group" aria-label={t(lang, "language")}>
  <button type="button" aria-pressed={lang === "fr"} lang="fr" onclick={() => onlang("fr")}>FR</button>
  <button type="button" aria-pressed={lang === "en"} lang="en" onclick={() => onlang("en")}>EN</button>
</div>

<style>
  .langs {
    display: flex;
    justify-self: start;
    padding: 3px;
    border-radius: var(--radius-pill);
    background: var(--ground);
  }

  .langs button {
    min-width: 44px;
    height: 32px;
    border: 0;
    border-radius: var(--radius-pill);
    background: none;
    font: 500 13px var(--font-code);
    color: var(--ink2);
    cursor: pointer;
  }

  .langs button[aria-pressed="true"] {
    background: var(--paper);
    color: var(--ink);
    font-weight: 600;
    box-shadow: 0 1px 3px rgb(27 35 48 / 0.16);
  }
</style>
