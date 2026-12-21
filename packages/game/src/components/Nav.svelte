<script lang="ts">
  import { ACT_COUNT, levelsOfAct, type GameLevel } from "../lib/levels.js";
  import { ACT_SCALES, ACT_TITLES, t, type Lang } from "../lib/i18n.js";
  import Icon from "./Icon.svelte";

  interface Props {
    act: number;
    current: string;
    lang: Lang;
    isDone: (key: string) => boolean;
    isOpen: (key: string) => boolean;
    onpick: (level: GameLevel) => void;
    onlang: (lang: Lang) => void;
    /** Opens the act's first level still to play. */
    onact: (act: number) => void;
    onexport: () => void;
    onimport: (file: File) => void;
  }

  let { act, current, lang, isDone, isOpen, onpick, onlang, onact, onexport, onimport }: Props = $props();
  let picker = $state<HTMLInputElement | null>(null);

  function picked(): void {
    const file = picker?.files?.[0];
    if (picker !== null) picker.value = "";
    if (file !== undefined) onimport(file);
  }

  const version = __GAME_VERSION__;
  const commit = __GAME_COMMIT__.slice(0, 12);
  const acts = Array.from({ length: ACT_COUNT }, (_, i) => i + 1);
  const levels = $derived(levelsOfAct(act));
  const done = $derived(levels.filter((l) => isDone(l.key)).length);
</script>

<nav class="rail" aria-label={t(lang, "acts")}>
  <span class="mark" aria-hidden="true">ZE</span>
  <ol>
    {#each acts as n (n)}
      {@const playable = levelsOfAct(n).length > 0}
      <li>
        {#if playable}
          <button
            type="button"
            class="act"
            class:now={n === act}
            aria-current={n === act ? "step" : undefined}
            title="{t(lang, 'act')} {n} · {ACT_TITLES[n]?.[lang] ?? ''}"
            onclick={() => onact(n)}
          >
            <span class="visually-hidden">{t(lang, "act")}</span>
            {n}
            <span class="visually-hidden">, {ACT_TITLES[n]?.[lang]}</span>
          </button>
        {:else}
          <span class="act off" title="{t(lang, 'act')} {n} · {t(lang, 'actLocked')}">
            <span class="visually-hidden">{t(lang, "act")}</span>
            {n}
            <span class="visually-hidden">, {t(lang, "actLocked")}</span>
          </span>
        {/if}
      </li>
    {/each}
  </ol>
</nav>

<nav class="list" aria-labelledby="act-title">
  <div class="act-head">
    <h2 id="act-title">{ACT_TITLES[act]?.[lang]}</h2>
    <p class="count">
      <span class="scale">{t(lang, "act")} <span class="mono">{act}</span> · {ACT_SCALES[act]?.[lang]}</span>
      · <span class="mono">{done}/{levels.length}</span> {t(lang, done > 1 ? "certifiedMany" : "certifiedOne")}
    </p>
  </div>
  <ol>
    {#each levels as l (l.key)}
      {@const open = isOpen(l.key)}
      {@const certified = isDone(l.key)}
      <li>
        <button
          type="button"
          class="level"
          class:current={l.key === current}
          class:done={certified}
          disabled={!open}
          aria-current={l.key === current ? "page" : undefined}
          onclick={() => onpick(l)}
        >
          <span class="num">{l.level.act}.{l.level.order}</span>
          <span class="name">{l.level.title[lang]}</span>
          <span class="state" title={certified ? t(lang, "stateDone") : open ? t(lang, "stateOpen") : t(lang, "stateLocked")}>
            {#if certified}<Icon name="check" size={14} />{:else if !open}<Icon name="lock" size={14} />{/if}
            <span class="visually-hidden">{certified ? t(lang, "stateDone") : open ? t(lang, "stateOpen") : t(lang, "stateLocked")}</span>
          </span>
        </button>
      </li>
    {/each}
  </ol>
  <div class="foot">
    <section class="keep" aria-labelledby="keep-title">
      <h3 id="keep-title">{t(lang, "keepTitle")}</h3>
      <p>{t(lang, "keepWhere")}</p>
      <div class="keep-actions">
        <button type="button" class="pill quiet" title={t(lang, "exportTip")} onclick={onexport}><Icon name="download" size={14} />{t(lang, "exportProgress")}</button>
        <button type="button" class="pill quiet" title={t(lang, "importTip")} onclick={() => picker?.click()}><Icon name="upload" size={14} />{t(lang, "importProgress")}</button>
        <input bind:this={picker} type="file" accept=".json,application/json" hidden onchange={picked} />
      </div>
    </section>
    <div class="preferences">
      <div class="langs" role="group" aria-label={t(lang, "language")}>
        <button type="button" aria-pressed={lang === "fr"} lang="fr" onclick={() => onlang("fr")}>FR</button>
        <button type="button" aria-pressed={lang === "en"} lang="en" onclick={() => onlang("en")}>EN</button>
      </div>
      <p class="build-info">
        <span><span class="visually-hidden">{"Version "}</span>v{version}</span>
        <span><span class="visually-hidden">{"Commit "}</span>{commit}</span>
      </p>
    </div>
  </div>
</nav>

<style>
  .foot {
    display: grid;
    gap: 14px;
    margin-top: auto;
    padding: 16px 20px 20px;
    border-top: 1px solid var(--hair2);
  }

  .keep h3 {
    font-size: 14px;
    font-weight: 600;
  }

  .keep p {
    margin-top: 2px;
    font-size: 13px;
    line-height: 1.45;
    color: var(--mute);
  }

  .keep-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px;
    margin-top: 10px;
  }

  .keep-actions .pill {
    justify-content: center;
    gap: 5px;
    height: 32px;
    padding: 0 8px;
    font-size: 14px;
  }

  .preferences {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }

  .build-info {
    display: grid;
    font: 400 12px/1.5 var(--font-code);
    text-align: right;
    color: var(--ink2);
    user-select: text;
    overflow-wrap: anywhere;
  }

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

  .rail {
    grid-area: rail;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 14px;
    padding: 18px 0;
    background: var(--ink);
    color: #fff;
  }

  .mark {
    font: 600 14px var(--font-code);
    letter-spacing: 0.02em;
    padding-bottom: 6px;
    border-bottom: 2px solid var(--treated);
  }

  .rail ol {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .act {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    font: 500 14px var(--font-code);
    color: #c3ccd7;
  }

  button.act {
    border: 0;
    background: none;
    cursor: pointer;
    transition: background-color 0.15s, color 0.15s;
  }

  button.act:hover:not(.now) {
    background: rgb(255 255 255 / 0.1);
    color: #fff;
  }

  /* The act hue is too dark on the ink rail for a focus ring. */
  button.act:focus-visible {
    outline-color: #fff;
  }

  .act.off {
    color: #8592a3;
  }

  .act.now {
    background: var(--act);
    color: #fff;
    font-weight: 600;
  }

  .list {
    grid-area: list;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
    background: var(--paper);
    border-right: 1px solid var(--hair);
  }

  .act-head {
    padding: 20px 20px 16px;
    border-bottom: 1px solid var(--hair2);
  }

  .scale {
    color: var(--act);
    font-weight: 500;
  }

  h2 {
    font-size: 20px;
    font-weight: 600;
    line-height: 1.2;
    text-wrap: balance;
  }

  .count {
    margin-top: 6px;
    font-size: 13px;
    color: var(--mute);
  }

  .mono {
    font-family: var(--font-code);
  }

  .list ol {
    padding: 10px 10px 20px;
    display: grid;
    gap: 2px;
  }

  .level {
    display: grid;
    grid-template-columns: 32px 1fr 16px;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 44px;
    padding: 8px 10px;
    border: 0;
    border-radius: 8px;
    background: none;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.15s;
  }

  .level:hover:not(:disabled) {
    background: var(--wash);
  }

  .level:disabled {
    cursor: default;
    color: var(--mute);
  }

  .level.current {
    background: var(--act-wash);
  }

  .num {
    font: 500 13px var(--font-code);
    color: var(--mute);
  }

  .current .num {
    color: var(--act);
    font-weight: 600;
  }

  .name {
    font-size: 14px;
    line-height: 1.3;
  }

  .current .name {
    font-weight: 500;
  }

  .state {
    display: grid;
    place-items: center;
    color: var(--mute);
  }

  .done .state {
    color: var(--treated);
  }
</style>
