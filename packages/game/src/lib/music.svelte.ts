import { barSamples, renderBar, sampleRate, themes } from "./score-music.js";

const key = "zeroemit:music:v1";

function preferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null");
    if (Number.isInteger(saved?.volume) && saved.volume > 0 && saved.volume <= 100 && typeof saved.muted === "boolean")
      return { volume: Number(saved.volume), muted: Boolean(saved.muted) };
  } catch { /* Local storage may be disabled. */ }
  return { volume: 32, muted: false };
}

const initial = preferences();
type Playing = { act: number; source: AudioBufferSourceNode; gain: GainNode };

/** A single transport shared by the prologue, send-off and game. */
class Music {
  muted = $state(initial.muted);
  volume = $state(initial.volume);
  available = $state(typeof globalThis.AudioContext === "function");
  act = $state(1);
  #context?: AudioContext;
  #master?: GainNode;
  #playing: Playing | undefined;

  #play() {
    const ctx = this.#context;
    const theme = themes.get(this.act);
    if (!ctx || !this.#master || this.#playing?.act === this.act) return;
    if (this.#playing) {
      const { source, gain } = this.#playing;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, .06);
      source.stop(ctx.currentTime + .32);
      this.#playing = undefined;
    }
    if (!theme) return;
    const samples = barSamples(theme);
    const buffer = ctx.createBuffer(1, samples * theme.phrases.length, sampleRate);
    for (let i = 0; i < theme.phrases.length; i++) buffer.copyToChannel(renderBar(theme, i), 0, i * samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(1, ctx.currentTime, .085);
    source.connect(gain).connect(this.#master);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
    this.#playing = { act: this.act, source, gain };
  }

  #sync() {
    if (!this.available) return;
    try {
      if (this.muted || document.hidden) {
        if (this.#context?.state === "running") void this.#context.suspend().catch(() => {});
        return;
      }
      if (!this.#context) {
        this.#context = new AudioContext();
        this.#master = this.#context.createGain();
        this.#master.gain.value = 0;
        this.#master.connect(this.#context.destination);
      }
      const ctx = this.#context;
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      this.#master!.gain.setTargetAtTime(this.volume / 100, ctx.currentTime, .02);
      this.#play();
    } catch {
      this.available = false;
      void this.#context?.close().catch(() => {});
    }
  }

  select(act: number) {
    this.act = act;
    if (this.#context) this.#sync();
  }

  change(muted: boolean, volume = this.volume) {
    this.muted = muted || volume === 0;
    if (volume > 0) this.volume = volume;
    try { localStorage.setItem(key, JSON.stringify({ muted: this.muted, volume: this.volume })); } catch { /* In-memory only. */ }
    this.#sync();
  }

  listen() {
    const controller = new AbortController();
    const options = { signal: controller.signal, passive: true };
    const activate = (event: Event) => {
      if (event.target instanceof Element && event.target.closest("[data-music]")) return;
      if (this.#context?.state !== "running" && !this.muted) this.#sync();
    };
    for (const event of ["pointerdown", "keydown", "wheel"]) window.addEventListener(event, activate, options);
    document.addEventListener("visibilitychange", () => { if (this.#context) this.#sync(); }, options);
    return () => {
      controller.abort();
      void this.#context?.close().catch(() => {});
    };
  }
}

export const music = new Music();
