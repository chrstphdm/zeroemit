/** Original 16-bar loops. Degrees 1…7, 8…e in the octave above, . rest,
 * _ sustain. Each cell is an eighth note. No samples or network requests. */
export interface Theme {
  title: { fr: string; en: string };
  bpm: number;
  root: number;
  mode: readonly number[];
  chords: string;
  phrases: string[];
  bass: string;
  sync: number;
  pulse: number;
}

const major = [0, 2, 4, 5, 7, 9, 11];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const mixolydian = [0, 2, 4, 5, 7, 9, 10];

export const themes: ReadonlyMap<number, Theme> = new Map([
  [1, {
    title: { fr: "Bateaux de liège", en: "Cork boats" },
    bpm: 106, root: 62, mode: major, chords: "1645124563454265", bass: "1..51.5.", sync: .06, pulse: .25,
    phrases: [
      "3_5.6_5.", "3__2.1..", ".1346_5.", "2___..12",
      "3_5.8_7.", "6__5.2..", "4_3.2_1.", "2___..35",
      "6.8_9_8.", "7_5.3__.", ".468a_9.", "7___..55",
      "6_4.3_1.", "2_4.6_5.", "3__2.1.3", "2___..12",
    ],
  }],
  [2, {
    title: { fr: "Le fil de l’eau", en: "Downstream" },
    bpm: 116, root: 60, mode: mixolydian, chords: "1741142717412417", bass: "1.5..151", sync: .12, pulse: .375,
    phrases: [
      ".35.8_5.", "4.2_..72", "6_54.31.", "5___.1.2",
      ".35.8_9.", "a.8_..64", "2_46.54.", "2___.4.2",
      "3_58.9a.", "9_7.5_4.", "6.8_.654", "3___..35",
      "9.6_4.2.", "6_5.4_6.", "5.3_..12", "4_2..7..",
    ],
  }],
  [3, {
    title: { fr: "La vanne du bief", en: "Sluice gate" },
    bpm: 99, root: 62, mode: dorian, chords: "1425174314752415", bass: "1..5.31.", sync: 0, pulse: .5,
    phrases: [
      "1__3.52.", "4.6_5__.", "2_4..621", "5___..32",
      "1__3.58.", "7.4_2__.", "6_54.32.", "3___..55",
      "8.9_a_8.", "6__4.654", "7.9_7_4.", "5___..32",
      "2.4_6_4.", "8_6.4.2.", "3__5.321", "2___..5.",
    ],
  }],
  [4, {
    title: { fr: "Deux coques orange", en: "Twin orange hulls" },
    bpm: 126, root: 65, mode: major, chords: "1456162545136415", bass: "1.151.53", sync: .025, pulse: .25,
    phrases: [
      "5.35.8_5", ".64.3_1.", "2.57.9_7", "6___..35",
      "8.58.9_8", ".65.3_1.", "4.26.4_3", "2___.125",
      "6.46.8_6", ".75.2_5.", "8_9a.8_5", "7___..58",
      "6.35.6_5", ".46.8_6.", "5_32.1.3", "2___..23",
    ],
  }],
  [5, {
    title: { fr: "La roue du moulin", en: "Mill wheel" },
    bpm: 111, root: 57, mode: dorian, chords: "1437145214734275", bass: "1.5.81.5", sync: .145, pulse: .375,
    phrases: [
      "3.581_3.", "4_6.8__.", "5.783_5.", "4_2.7__.",
      "8.538_5.", "6_4.2__.", ".2579_8.", "6___..45",
      "a.98.5_3", "6_8.9__.", "7.42.7_9", "a___..85",
      "4.686_4.", "2_4.6__.", "7.942_4.", "5___..12",
    ],
  }],
  [8, {
    title: { fr: "Retour sous le pont", en: "Back under the bridge" },
    bpm: 94, root: 62, mode: major, chords: "6415245163454215", bass: "1...5.3.", sync: .04, pulse: .5,
    phrases: [
      "6__5.3.1", "4___..46", "5.3_2_1.", "2___..35",
      "6__4.2.1", "4_6.8__.", "7.5_2.3.", "1____.35",
      "6.8_9_8.", "a___..75", "6_4.8_6.", "5___..23",
      "4_6.5_4.", "2__4.321", "3_5.6_5.", "2___..35",
    ],
  }],
]);

export const sampleRate = 24000;
const tau = 2 * Math.PI;
type Voice = "lead" | "bass" | "bell" | "kick" | "snare" | "hat";

/** Render one bar at a time at a fixed sample rate.
 * The loop is assembled from sample-aligned bars, never from JS timer ticks. */
export function barSamples(theme: Theme): number {
  return Math.round(240 * sampleRate / theme.bpm);
}

export function renderBar(theme: Theme, bar: number): Float32Array<ArrayBuffer> {
  const size = barSamples(theme);
  const out = new Float32Array(size);
  const degree = (n: number) => theme.root + theme.mode[(n - 1) % 7]! + Math.floor((n - 1) / 7) * 12;
  const chord = Number(theme.chords[bar]);
  const start = (i: number) => Math.round(size * (i + (i % 2) * theme.sync) / 8);
  let seed = 997 + bar * 41;
  function play(voice: Voice, at: number, length: number, midi: number, volume: number) {
    const freq = 440 * 2 ** ((midi - 69) / 12);
    const samples = Math.min(size - at, Math.round(sampleRate * length));
    const attack = voice === "lead" ? .012 : .004;
    let noise = 0;
    for (let j = 0; j < samples; j++) {
      const t = j / sampleRate;
      const phase = t * freq;
      const u = phase % 1;
      const triangle = 4 * Math.abs(u - .5) - 1;
      const envelope = Math.min(1, t / attack, (samples - j - 1) / (sampleRate * .046));
      let v: number;
      if (voice === "lead") {
        const pulse = (u < theme.pulse ? 1 : 0) - theme.pulse;
        v = (triangle * .62 + pulse * .75) / (1 + t * 1.8);
      } else if (voice === "bass") {
        v = triangle * (.9 - .35 * j / samples);
      } else if (voice === "bell") {
        v = (triangle + .36 * Math.sin(2 * tau * phase)) / (1 + t * 18);
      } else if (voice === "kick") {
        v = Math.sin(tau * (55 * t + 2.8 * (1 - Math.exp(-44 * t)))) * Math.exp(-19 * t);
      } else {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const next = seed / 2147483648 - 1;
        v = voice === "hat" ? (next - noise) * Math.exp(-68 * t) :
          (.7 * next + .3 * Math.sin(tau * 190 * t)) * Math.exp(-27 * t);
        noise = next;
      }
      out[at + j] = out[at + j]! + v * volume * envelope;
    }
  }

  const phrase = theme.phrases[bar]!;
  const lively = theme.bpm >= 110;
  for (let i = 0; i < 8; i++) {
    const at = start(i);
    const n = parseInt(phrase[i]!, 16);
    if (Number.isFinite(n)) {
      let end = i + 1;
      while (phrase[end] === "_") end++;
      const length = (start(end) - at) / sampleRate;
      play("lead", at, length * .92, degree(n), .21);
      if (i < 6) play("bell", start(i + 2), length, degree(n), .052);
    }
    const bass = Number(theme.bass[i]);
    if (bass) play("bass", at, lively ? .21 : .39, degree(chord + bass - 1) - 24, .26);
    if (i % 2 === 1 || (bar >= 8 && i === 4)) {
      const offsets = bar % 2 ? [4, 2, 0, 2] : [0, 2, 4, 2];
      play("bell", at, .24, degree(chord + offsets[Math.floor(i / 2)]!) + (chord < 4 ? 12 : 0), .088);
    }
    if (i === 0 || (i === 4 && bar % 4 !== 3) || (lively && i === 7 && bar % 2))
      play("kick", at, .21, 0, .23);
    if (i === 2 || i === 6) play("snare", at, .15, 0, lively ? .13 : .078);
    if (i % 2 === 1 && (lively || bar >= 4)) play("hat", at, .065, 0, i === 3 ? .045 : .032);
  }
  return out;
}
