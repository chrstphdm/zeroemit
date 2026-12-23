<script lang="ts">
  import { untrack } from "svelte";
  import { levelsOfAct, ACT_COUNT, type GameLevel } from "../lib/levels.js";
  import { ACT_TITLES, t, type Lang } from "../lib/i18n.js";
  import { confluence, landmarks, routes } from "../lib/routes.js";
  import Icon from "./Icon.svelte";
  import river from "../art/river.svg";

  // Keep the second sampling branch anchored to the same stop on every itinerary.
  const eastBranch = `M260 515 C244 453 322 441 297 392 S269 366 ${confluence.x} ${confluence.y}`;

  let { current, lang, isDone, isOpen, onpick, onclose }: {
    current: GameLevel;
    lang: Lang;
    isDone: (key: string) => boolean;
    isOpen: (key: string) => boolean;
    onpick: (l: GameLevel) => void;
    onclose: () => void;
  } = $props();

  const acts = Array.from({ length: ACT_COUNT }, (_, i) => i + 1).filter(n => levelsOfAct(n).length);
  let act = $state(untrack(() => current.level.act));
  let dialog: HTMLDialogElement;
  let itinerary: HTMLElement;
  let actNav: HTMLElement;
  let hover = $state<string | null>(null);
  const levels = $derived(levelsOfAct(act));
  const stops = $derived(levels.map(l => ({ l, point: routes[l.level.id], done: isDone(l.key), open: isOpen(l.key) })));
  const count = $derived(stops.filter(s => s.done).length);
  const route = $derived(stops.map(({point}) => point ? point.x + "," + point.y : "").join(" "));
  const selected = $derived(stops.find(s => s.l.key === current.key));
  $effect(() => { dialog.showModal(); });

  function show(n: number) {
    act = n;
    hover = null;
    itinerary.scrollTop = 0;
  }

  function locate() {
    show(current.level.act);
    actNav.querySelectorAll("button")[acts.indexOf(current.level.act)]?.focus();
  }

  function visit(l: GameLevel) {
    if (!isOpen(l.key)) return;
    dialog.close();
    onpick(l);
  }
</script>

<dialog bind:this={dialog} onclose={onclose} aria-labelledby="valley-title">
  <header>
    <h2 id="valley-title">{t(lang, "valley")}</h2>
    <nav bind:this={actNav} aria-label={t(lang, "acts")}>
      {#each acts as n}
        {@const group = levelsOfAct(n)}
        <button type="button" aria-pressed={act === n} onclick={() => show(n)}>
          {t(lang, "act")} {n}
          <small>{group.filter(l => isDone(l.key)).length}/{group.length}</small>
        </button>
      {/each}
    </nav>
    <button class="dismiss" type="button" onclick={() => dialog.close()}>{t(lang, "close")} <Icon name="cross"/></button>
  </header>
  <div class="sheet">
    <div class="terrain">
      <div class="chart">
        <svg viewBox="0 0 800 500" aria-hidden="true">
          <image href={river} width="800" height="500" />
          <g fill="none">
            <path d={eastBranch} stroke="#96b393" stroke-width="36" />
            <path d={eastBranch} stroke="#f7edc7" stroke-width="30" />
            <path d={eastBranch} stroke="#508e96" stroke-width="22" />
            <path d={eastBranch} stroke="#82c5c6" stroke-width="19" />
            <path d={eastBranch} stroke="#69adb8" stroke-width="11" />
            <path d={eastBranch} stroke="#bce3d8" stroke-width="2" stroke-dasharray="6 16 11 28" />
          </g>
          <g class="places">
            {#each landmarks as mark}
              <text x={mark.x} y={mark.y} text-anchor="middle">{mark[lang]}</text>
            {/each}
          </g>
          <polyline points={route} fill="none" stroke="#fff9e7" stroke-width="8" stroke-linejoin="round"/>
          {#each stops as stop, i (stop.l.key)}
            {@const prev = stops[i - 1]}
            {#if prev?.point && stop.point}
              <line x1={prev.point.x} y1={prev.point.y} x2={stop.point.x} y2={stop.point.y}
                stroke={prev.done ? "var(--treated-deep)" : "var(--ink)"} stroke-width="4"
                stroke-dasharray={prev.done ? "none" : "7 5"}/>
            {/if}
          {/each}
        </svg>
        {#each stops as stop (stop.l.key)}
          {@const { l, point, done, open } = stop}
          {#if point}
            <button type="button" class="pin" class:here={l.key === current.key} class:done
              class:hot={hover === l.key} style:left="{point.x / 8}%" style:top="{point.y / 5}%"
              aria-current={l.key === current.key ? "step" : undefined}
              aria-label="{act}.{l.level.order} · {point[lang]} · {l.level.title[lang]} · {t(lang, done ? 'stateDone' : open ? 'stateOpen' : 'stateLocked')}"
              title="{point[lang]} · {l.level.title[lang]}" disabled={!open}
              onpointerenter={() => hover = l.key} onpointerleave={() => hover = null}
              onfocus={() => hover = l.key} onblur={() => hover = null}
              onclick={() => visit(l)}>
              {l.level.order}
              {#if done || !open}<span><Icon name={done ? "check" : "lock"} size={13} /></span>{/if}
            </button>
          {/if}
        {/each}
      </div>
    </div>
    <section bind:this={itinerary}>
      <h3>{ACT_TITLES[act]?.[lang]}</h3>
      <p>{count}/{levels.length} {t(lang, "missionsDone")}</p>
      <ol>
        {#each stops as stop (stop.l.key)}
          {@const { l, point, done, open } = stop}
          <li>
            <button type="button" class:here={l.key === current.key} class:done class:hot={hover === l.key}
              disabled={!open} aria-current={l.key === current.key ? "step" : undefined}
              onpointerenter={() => hover = l.key} onpointerleave={() => hover = null}
              onfocus={() => hover = l.key} onblur={() => hover = null}
              onclick={() => visit(l)}>
              <b>{act}.{l.level.order}</b>
              <span>{l.level.title[lang]}</span>
              {#if done || !open}<Icon name={done ? "check" : "lock"} size={14} />{/if}
              <small>{point?.[lang]}</small>
            </button>
          </li>
        {/each}
      </ol>
    </section>
  </div>
  <footer>
    <span><i class="here"></i>{t(lang, "mapHere")} {current.level.act}.{current.level.order}</span>
    <span><Icon name="check"/>{t(lang, "stateDone")}</span>
    <span><i></i>{t(lang, "stateOpen")}</span>
    <span><Icon name="lock"/>{t(lang, "stateLocked")}</span>
    {#if !selected}<button type="button" onclick={locate}>{t(lang, "locate")}</button>{/if}
  </footer>
</dialog>

<style>
  dialog {
    --aside:clamp(314px, 28vw, 350px);
    width:min(94vw, 1320px, max(940px, calc((94vh - 118px) * 1.6 + var(--aside))));
    max-height:94vh;
    padding:0;
    border:0;
    border-radius:var(--radius);
    background:var(--paper);
    color:var(--ink);
  }
  dialog::backdrop {background:rgb(13 23 38 / .65);}
  header, nav, footer, footer span, .dismiss {display:flex; align-items:center;}
  header {padding: 12px 20px; gap:24px; justify-content:space-between; border-bottom:1px solid var(--hair);}
  h2 {font-size:25px; letter-spacing:-.02em;}
  button {background:none; border:none; cursor:pointer; padding:0; font-weight:500; color:var(--ink);}
  button:disabled {cursor:default;}
  nav {gap:10px;}
  nav button {display:flex; align-items:center; gap:8px; padding:8px 10px; border-bottom:3px solid transparent; }
  nav button[aria-pressed=true] {border-color:var(--act); color:var(--act); font-weight:650;}
  nav small {font:500 12px var(--font-code); color:var(--ink2);}
  .dismiss {gap:8px; min-height:40px;}
  nav button:hover, .dismiss:hover, footer button:hover {color:var(--act);}
  .sheet {display:grid; grid-template-columns:minmax(0,1fr) var(--aside);}
  .terrain {display:grid; align-items:center; background:#e9e6c6;}
  .chart {width:100%; aspect-ratio:8/5; position:relative;}
  .chart > svg {display:block; width:100%;}
  .places {font:600 16px var(--font-ui); fill:#353e34; stroke:#faf5db; stroke-width:5px; stroke-linejoin:round; paint-order:stroke;}
  .pin {
    position:absolute;
    transform: translate(-50%, -50%);
    width:clamp(34px,3vw,42px);
    aspect-ratio:1;
    border-radius:50%;
    background: var(--ink);
    box-shadow:0 0 0 3px #fff9e7,0 3px 4px 3px #14261d45;
    font:600 16px var(--font-code);
    color:white;
  }
  .pin:disabled {background:#fff9e7; color:var(--ink2); border:2px solid var(--ink2);}
  .pin.done {background:var(--treated-deep);}
  .pin.here {background:var(--act); box-shadow:0 0 0 3px white,0 0 0 6px var(--act);}
  .pin span {display:grid; place-items:center; width:19px; height:19px; position:absolute; right:-6px; bottom:-5px;
    background:var(--ink); color:white; border:1px solid white; border-radius:50%;}
  .pin.done span {background:var(--treated-deep);}
  .pin.hot, .pin:focus-visible {outline:3px solid var(--ink); outline-offset:7px;}
  section {padding:14px 12px 8px; contain:size; overflow:auto; min-height:0;}
  h3 {font-size:21px; line-height:1.2;}
  h3, section p {margin-inline:10px;}
  section p {color:var(--ink2); font-size:14px; margin-block:3px 10px;}
  li button {display:grid; grid-template-columns:36px 1fr 16px; text-align:left; width:100%; align-items:center; padding:7px 10px; gap:2px 6px; line-height:1.2; border-radius:6px;}
  li b {font:500 14px var(--font-code);}
  li small {grid-column:2; color:var(--ink2); font-size:13px; font-weight:400;}
  li button:disabled {color:var(--mute);}
  li button.done :global(svg) {color:var(--treated-deep);}
  li .here {background:var(--act-wash); color:var(--act);}
  li .hot:disabled {background:var(--ground);}
  li .hot {background:var(--select);}
  footer {border-top:1px solid var(--hair); min-height:50px; padding:6px 20px; gap:26px; font-size:14px;}
  footer span {gap:7px;}
  footer button {margin-left:auto; color:var(--act); text-decoration:underline;}
  i {display:block; width:13px; height:13px; border-radius:50%; background:var(--ink);}
  i.here {background:var(--act);}
  @media (max-height:800px), (max-width:1250px) {
    section {padding:8px 10px 0;}
    section p {margin-block:0 6px;}
    h3 {font-size:19px;}
    li button {font-size:14px; padding:5px 10px; row-gap:1px;}
  }
</style>
