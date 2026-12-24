<script lang="ts">
  import { ACT_COUNT, levelsOfAct, type GameLevel } from "../lib/levels.js";
  import { ACT_SCALES, ACT_TITLES, t, type Lang } from "../lib/i18n.js";
  import Music from "./Music.svelte";
  import Language from "./Language.svelte";
  import Icon from "./Icon.svelte";

  interface Props {
    expanded: boolean;
    act: number;
    current: string;
    lang: Lang;
    isDone: (key: string) => boolean;
    isOpen: (key: string) => boolean;
    onpick: (level: GameLevel) => void;
    onlang: (lang: Lang) => void;
    /** Opens the act's first level still to play. */
    onact: (act: number) => void;
    onmap: () => void;
    onstory: ((part: "opening" | "closing") => void) | null;
    finalAct: boolean;
    onhome: () => void;
    onexport: () => void;
    onimport: (file: File) => void;
  }

  let { expanded, act, current, lang, isDone, isOpen, onpick, onlang, onact, onmap, onstory, finalAct, onhome, onexport, onimport }: Props = $props();
  let list = $state<HTMLOListElement>();
  $effect(() => {
    if (expanded && current) list?.querySelector(".current")?.scrollIntoView({ block: "nearest" });
  });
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
  <button type="button" class="mark" aria-label={t(lang, "home")} title={t(lang, "home")} onclick={onhome}>ZE</button>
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
          {@const state = t(lang, "actLocked")}
          <span class="act off" title="{t(lang, 'act')} {n} · {state}">
            <span class="visually-hidden">{t(lang, "act")}</span>
            {n}
            <span class="visually-hidden">, {state}</span>
          </span>
        {/if}
      </li>
    {/each}
  </ol>
  <Music {lang} rail />
</nav>

<nav class="list" id="levels" hidden={!expanded} aria-labelledby="act-title">
  <div class="act-head">
    <button class="map" type="button" aria-haspopup="dialog" onclick={onmap}>
      <svg aria-hidden="true" width="17" height="17" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5">
        <path d="M1 4L6 2l6 2 5-2v12l-5 2-6-2-5 2zM6 2v12M12 4v12"/>
      </svg>
      {t(lang, "campaign")}
    </button>
    <h2 id="act-title">{ACT_TITLES[act]?.[lang]}</h2>
    <p class="count">
      <span class="scale">{t(lang, "act")} <span class="mono">{act}</span> · {ACT_SCALES[act]?.[lang]}</span>
      · <span class="mono">{done}/{levels.length}</span> {t(lang, done > 1 ? "certifiedMany" : "certifiedOne")}
    </p>
    {#if onstory}
      <div class="chapters">
        <button type="button" class="opening-link" aria-haspopup="dialog" onclick={() => onstory?.("opening")}>
          <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true">
            <path d="M1 3Q4 2 8 4Q12 2 15 3V13Q12 12 8 14Q4 12 1 13ZM8 4V14" />
          </svg>
          {t(lang, "opening")}
        </button>
        {#if levels.length && isDone(levels[levels.length - 1]!.key)}
          <button type="button" class="closing-link" aria-haspopup="dialog" onclick={() => onstory?.("closing")}>
            {t(lang, finalAct ? "epilogue" : "closing")}
          </button>
        {/if}
      </div>
    {/if}
  </div>
  <ol bind:this={list}>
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
      <Language {lang} {onlang} />
      <p class="build-info">
        <span>{import.meta.env.VITE_PUBLIC_BETA === "1" ? t(lang, "beta") + " " : ""}<span class="visually-hidden">{"Version "}</span><span class="version">v{version}</span></span>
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
    padding: 16px 14px;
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

  .version { white-space: nowrap; }

  .build-info {
    display: grid;
    font: 400 12px/1.5 var(--font-code);
    text-align: right;
    color: var(--ink2);
    user-select: text;
    overflow-wrap: anywhere;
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
    border: 0;
    padding: 0 6px 6px;
    color: inherit;
    background: none;
    cursor: pointer;
    border-bottom: 2px solid var(--treated);
  }

  .mark:hover { border-color: var(--treated-wash); }
  .mark:focus-visible {
    outline-color: white;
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
    color: #a4afbd;
    position: relative;
  }

  .act.off::after {
    content: "";
    position: absolute;
    inset: 5px;
    border-radius: 50%;
    border: 1px dashed #647180;
  }

  .act.now {
    background: var(--act);
    color: #fff;
    font-weight: 600;
  }

  .list[hidden] { display: none; }

  .list {
    grid-area: list;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
    background: var(--paper);
    border-right: 1px solid var(--hair);
  }

  @media (max-height: 700px) {
    .list .foot { padding-block: 10px; gap: 8px; }
    .list .level { min-height: 36px; padding-block: 5px; }
    .list ol { padding-block: 6px; }
  }

  .act-head {
    padding: 14px 18px 8px;
    border-bottom: 1px solid var(--hair2);
  }

  .chapters { display: flex; align-items: center; gap: 16px; margin-top: 3px; }
  .chapters button {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 28px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--act);
    font-size: 14px;
    font-weight: 550;
    cursor: pointer;
  }
  .chapters button:hover { text-decoration: underline; text-underline-offset: 3px; }

  .map {
    float:right;
    display:flex;
    align-items:center;
    gap:4px;
    background:none;
    color:var(--act);
    font-weight:550;
    font-size:14px;
    min-height:32px;
    margin:-4px 0 0 6px;
    padding:0;
    border:0;
    cursor:pointer;
  }
  .map:hover {text-decoration:underline; text-underline-offset:3px;}
  .count {clear:both;}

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
    position: relative;
    overflow-y: auto;
    min-height: 0;
    padding: 8px 0 20px;
    display: grid;
    gap: 2px;
  }

  .level {
    display: grid;
    grid-template-columns: 32px 1fr 16px;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 38px;
    padding: 7px 14px;
    border: 0;
    border-radius: 0;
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
    box-shadow: inset 3px 0 var(--act);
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
