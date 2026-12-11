/**
 * Interface texts, in French and English. Level texts come from the level
 * files (`fr`/`en` fields); names of pollutants and terrains follow the
 * glossary of docs/02-univers.md.
 */
import type { Lang, Pollutant, Terrain } from "@zeroemit/levels";

export type { Lang };

type Dict = Record<string, { fr: string; en: string }>;

const UI = {
  acts: { fr: "Actes", en: "Acts" },
  act: { fr: "Acte", en: "Act" },
  levels: { fr: "Niveaux", en: "Levels" },
  actLocked: { fr: "pas encore dans le navigateur", en: "not in the browser yet" },
  stateDone: { fr: "certifié", en: "certified" },
  certifiedOne: { fr: "certifié", en: "certified" },
  certifiedMany: { fr: "certifiés", en: "certified" },
  stateOpen: { fr: "ouvert", en: "open" },
  stateLocked: { fr: "verrouillé", en: "locked" },
  goal: { fr: "Objectif", en: "Goal" },
  hint: { fr: "Indice", en: "Hint" },
  hintsDone: { fr: "Indices", en: "Hints" },
  hintCost: { fr: "coûte {pct} du score local", en: "costs {pct} of the local score" },
  hintAll: { fr: "Tous les indices sont ouverts", en: "All hints are open" },
  hintClose: { fr: "Fermer les indices", en: "Close the hints" },
  run: { fr: "Lancer", en: "Run" },
  running: { fr: "Lancement…", en: "Running…" },
  rerun: { fr: "Relancer", en: "Run again" },
  reset: { fr: "Remettre le code de départ", en: "Restore the starter code" },
  resetConfirm: {
    fr: "Remettre le code de départ ? Ton code actuel sera perdu (les indices déjà ouverts restent comptés).",
    en: "Restore the starter code? Your current code will be lost (hints already opened still count).",
  },
  editor: { fr: "Éditeur, main.nf", en: "Editor, main.nf" },
  editorHelp: {
    fr: "Ctrl+Entrée (⌘+Entrée sur Mac) lance le code. Échap puis Tab pour sortir de l'éditeur.",
    en: "Ctrl+Enter (⌘+Enter on Mac) runs the code. Escape then Tab to leave the editor.",
  },
  plot: { fr: "La parcelle", en: "The plot" },
  plotHelp: { fr: "Les relevés du niveau. Survole une tuile pour le détail.", en: "This level's readings. Hover a tile for the detail." },
  threshold: { fr: "seuil", en: "threshold" },
  tile: { fr: "tuile", en: "tile" },
  tiles: { fr: "tuiles", en: "tiles" },
  legend: { fr: "Légende des polluants", en: "Pollutant key" },
  units: { fr: "unités", en: "units" },
  cellUnit: { fr: "1 case = 5 unités", en: "1 cell = 5 units" },
  noPollutant: { fr: "aucun polluant relevé", en: "no pollutant recorded" },
  plotUnits: { fr: "unités de pollution", en: "pollution units" },
  plotZone: { fr: "Zone {z}", en: "Zone {z}" },
  plotTotal: { fr: "total {n}", en: "total {n}" },
  thresholdMark: { fr: "seuil : {n} unités", en: "threshold: {n} units" },
  plotCleaned: { fr: "Parcelle dépolluée.", en: "Plot cleaned up." },
  console: { fr: "Console", en: "Console" },
  consoleEmpty: { fr: "Lance le code : sa sortie s'affiche ici.", en: "Run the code: its output shows here." },
  consoleNothing: { fr: "Le code n'a rien affiché.", en: "The code printed nothing." },
  checks: { fr: "Vérifications", en: "Checks" },
  checksPending: { fr: "pas encore lancé", en: "not run yet" },
  expected: { fr: "Attendu", en: "Expected" },
  expectedStdout: { fr: "Dans la console, dans cet ordre", en: "In the console, in this order" },
  expectedStdoutAny: { fr: "Dans la console, dans n'importe quel ordre", en: "In the console, in any order" },
  expectedView: { fr: "Affiché par `view`, dans cet ordre", en: "Shown by `view`, in this order" },
  expectedViewAny: { fr: "Affiché par `view`, dans n'importe quel ordre", en: "Shown by `view`, in any order" },
  expectedCount: { fr: "{ok}/{all} justes", en: "{ok}/{all} right" },
  lineRight: { fr: "juste :", en: "right:" },
  lineWrong: { fr: "fausse :", en: "wrong:" },
  lineGot: { fr: "obtenu :", en: "got:" },
  lineShort: { fr: "la ligne s'arrête là", en: "the line stops here" },
  extraOne: { fr: "1 ligne obtenue en trop, à voir dans la console", en: "1 extra line, see the console" },
  extraMany: { fr: "{n} lignes obtenues en trop, à voir dans la console", en: "{n} extra lines, see the console" },
  checkUses: { fr: "Le code utilise `{op}`", en: "The code uses `{op}`" },
  checkNotUses: { fr: "Le code n'utilise pas `{op}`", en: "The code does not use `{op}`" },
  checkExitSuccess: { fr: "Le lancement se termine sans erreur", en: "The run ends without an error" },
  checkExitError: { fr: "Le lancement se termine en erreur", en: "The run ends in an error" },
  checkUnsupported: { fr: "Vérification pas encore prise en charge dans le navigateur", en: "Check not supported in the browser yet" },
  lineMissing: { fr: "absente", en: "missing" },
  passed: { fr: "réussie", en: "passed" },
  failed: { fr: "échouée", en: "failed" },
  lintErrors: { fr: "Le code ne compile pas : corrige l'erreur soulignée.", en: "The code does not compile: fix the underlined error." },
  unsupported: {
    fr: "Le simulateur ne sait pas encore vérifier cette construction. Le vrai Nextflow l'accepte peut-être : le jeu préfère refuser que deviner.",
    en: "The simulator cannot check this construct yet. The real Nextflow may accept it: the game would rather refuse than guess.",
  },
  explainNull: {
    fr: "Une valeur vaut `null` à la ligne {line} : on ne peut pas lire sa propriété. Vérifie-la d'abord, ou lis-la avec `?.`.",
    en: "A value is `null` on line {line}: its property cannot be read. Check it first, or read it with `?.`.",
  },
  explainScript: {
    fr: "Le vrai Nextflow s'arrêterait aussi sur cette erreur. La position mène à la ligne en cause.",
    en: "The real Nextflow would stop on this error too. The position leads to the line at fault.",
  },
  timeout: {
    fr: "Le lancement a dépassé {s} secondes et a été arrêté. Une boucle sans fin ?",
    en: "The run went past {s} seconds and was stopped. An endless loop?",
  },
  crash: { fr: "Le simulateur a planté : {msg}", en: "The simulator crashed: {msg}" },
  summary: { fr: "{lines} ligne(s) affichée(s), {ok} vérification(s) sur {all} réussie(s).", en: "{lines} line(s) printed, {ok} of {all} check(s) passed." },
  certified: { fr: "certifiée", en: "certified" },
  certifiedLead: { fr: "Niveau certifié", en: "Level certified" },
  score: { fr: "Score local", en: "Local score" },
  scoreNote: {
    fr: "Le score local compte les indices ouverts. Le classement ne voit que ta solution.",
    en: "The local score counts the hints you opened. The leaderboard only sees your solution.",
  },
  next: { fr: "Niveau suivant", en: "Next level" },
  lastOfAct: { fr: "Dernier niveau disponible pour l'instant. La suite arrive bientôt.", en: "The last level available for now. More is on the way." },
  stay: { fr: "Rester ici", en: "Stay here" },
  docs: { fr: "Documentation Nextflow", en: "Nextflow documentation" },
  briefing: { fr: "Briefing", en: "Briefing" },
  start: { fr: "Au travail", en: "Get to work" },
  showBriefing: { fr: "Relire le briefing", en: "Read the briefing again" },
  language: { fr: "Langue", en: "Language" },
  skip: { fr: "Aller à l'éditeur", en: "Skip to the editor" },
  storageOff: {
    fr: "Le navigateur refuse le stockage local : ta progression ne sera pas gardée.",
    en: "The browser refuses local storage: your progress will not be kept.",
  },
  narrowTitle: { fr: "Zero Emit se joue sur ordinateur", en: "Zero Emit is played on a computer" },
  narrowBody: {
    fr: "On y écrit du vrai code, au clavier, avec l'éditeur et la console côte à côte. Reviens sur un écran d'au moins 1100 pixels de large. Ta progression reste dans le navigateur où tu as joué.",
    en: "You write real code there, at the keyboard, with the editor and the console side by side. Come back on a screen at least 1100 pixels wide. Your progress stays in the browser you played in.",
  },
  narrowZoom: {
    fr: "Tu as agrandi la page, ou ta fenêtre est étroite ? Tu peux continuer : l'écran garde sa largeur et défile sur le côté.",
    en: "Zoomed in, or a narrow window? You can go on: the screen keeps its width and scrolls sideways.",
  },
  narrowAnyway: { fr: "Continuer quand même", en: "Continue anyway" },
  flow: { fr: "Flux", en: "Flow" },
  flowPlan: { fr: "le plan de ton pipeline · lance-le pour voir les jetons circuler", en: "your pipeline's plan · run it to see the tokens move" },
  flowSeed: { fr: "graine {seed}", en: "seed {seed}" },
  flowStep: { fr: "pas", en: "step" },
  flowPlay: { fr: "Lecture", en: "Play" },
  flowPause: { fr: "Pause", en: "Pause" },
  flowNext: { fr: "Pas suivant", en: "Next step" },
  flowEnd: { fr: "Aller à la fin", en: "Go to the end" },
  flowReplay: { fr: "Rejouer", en: "Replay" },
  flowSpeed: { fr: "Vitesse", en: "Speed" },
  flowReseed: { fr: "Autre graine", en: "Another seed" },
  flowReseedTip: {
    fr: "Relance avec une autre graine : l'ordre d'arrivée peut changer, comme d'un lancement à l'autre du vrai Nextflow.",
    en: "Runs again with another seed: the arrival order may change, as from one run of the real Nextflow to the next.",
  },
  flowBigger: { fr: "Agrandir le flux", en: "Enlarge the flow" },
  flowSmaller: { fr: "Agrandir le code", en: "Enlarge the code" },
  flowLabel: { fr: "Flux du pipeline : stations et jetons", en: "Pipeline flow: stations and tokens" },
  flowReady: { fr: "Prêt : lecture pour rejouer le lancement.", en: "Ready: press play to replay the run." },
  flowDone: { fr: "Fin du lancement.", en: "End of the run." },
  flowTruncated: { fr: "Trace trop longue : seuls les {n} premiers événements sont rejoués.", en: "Trace too long: only the first {n} events are replayed." },
  flowStation: { fr: "{name}, ligne {line} : montrer dans le code", en: "{name}, line {line}: show in the code" },
  flowLines: { fr: "{n} → console", en: "{n} → console" },
  flowBin: { fr: "écartées", en: "dropped" },
  flowWaiting: { fr: "en attente", en: "waiting" },
  evEmitSource: { fr: "`{kind}` émet {value}", en: "`{kind}` emits {value}" },
  evEmit: { fr: "`{kind}` donne {value}", en: "`{kind}` gives {value}" },
  evDeliver: { fr: "{value} entre dans `{kind}`", en: "{value} enters `{kind}`" },
  evKeep: { fr: "{value} reste dans `{kind}` : il s'associe à chaque élément de l'autre channel", en: "{value} stays in `{kind}`: it pairs with every item of the other channel" },
  evGather: { fr: "{value} attend la fin du channel dans `{kind}`", en: "{value} waits in `{kind}` for the channel to end" },
  evWait: { fr: "{value} attend son partenaire devant `{kind}`", en: "{value} waits for its partner at `{kind}`" },
  evView: { fr: "`view` affiche la ligne {n} de la console", en: "`view` prints line {n} of the console" },
  evError: { fr: "Erreur : {msg}", en: "Error: {msg}" },
  "discard-filter": { fr: "`filter` écarte {value} : la condition est fausse", en: "`filter` drops {value}: the condition is false" },
  "discard-map-null": { fr: "`map` rend `null` pour {value} : rien n'est émis", en: "`map` returns `null` for {value}: nothing is emitted" },
  "discard-join-unmatched": { fr: "`join` abandonne {value} : aucun partenaire avec la même clé", en: "`join` drops {value}: no partner with the same key" },
  "discard-branch-none": { fr: "`branch` écarte {value} : aucune étiquette ne convient", en: "`branch` drops {value}: no label matches" },
  "discard-split-empty": { fr: "`splitCsv` : {value} n'a aucune ligne", en: "`splitCsv`: {value} has no row" },
  placeEdge: { fr: "en file sur {name}", en: "queued on {name}" },
  placeNode: { fr: "à la station `{kind}`", en: "at the `{kind}` station" },
  placeKeep: { fr: "reste dans `{kind}` : il s'associe à chaque élément de l'autre channel", en: "stays in `{kind}`: it pairs with every item of the other channel" },
  placeGather: { fr: "attend la fin du channel dans `{kind}`", en: "waits in `{kind}` for the channel to end" },
  placeWait: { fr: "attend son partenaire devant `{kind}`", en: "waits for its partner at `{kind}`" },
  placeWaitFrom: { fr: "venu de `{name}`, attend son partenaire devant `{kind}`", en: "from `{name}`, waits for its partner at `{kind}`" },
  placeOut: { fr: "sorti de `{kind}`", en: "out of `{kind}`" },
  link: { fr: "le lien", en: "the link" },
  keepTitle: { fr: "Ta progression", en: "Your progress" },
  keepWhere: { fr: "Elle reste dans ce navigateur. Exporte-la pour la garder ailleurs.", en: "It stays in this browser. Export it to keep it elsewhere." },
  exportProgress: { fr: "Exporter", en: "Export" },
  exportTip: { fr: "Télécharger ta progression dans un fichier", en: "Download your progress as a file" },
  importProgress: { fr: "Importer", en: "Import" },
  importTip: { fr: "Reprendre une progression depuis un fichier", en: "Load your progress from a file" },
  importTitle: { fr: "Importer une progression", en: "Import a progress file" },
  importFromFile: { fr: "Dans le fichier", en: "In the file" },
  importHere: { fr: "Dans ce navigateur", en: "In this browser" },
  importSaved: { fr: "enregistré le {date}", en: "saved on {date}" },
  levelsCertifiedOne: { fr: "{n} niveau certifié", en: "{n} level certified" },
  levelsCertifiedMany: { fr: "{n} niveaux certifiés", en: "{n} levels certified" },
  importExplain: {
    fr: "Fusionner garde, niveau par niveau, le meilleur des deux : un niveau certifié d'un côté le reste, et les indices ouverts restent comptés. Remplacer efface la progression de ce navigateur.",
    en: "Merging keeps the best of both, level by level: a level certified on either side stays certified, and opened hints still count. Replacing erases the progress in this browser.",
  },
  importMerge: { fr: "Fusionner", en: "Merge" },
  importReplace: { fr: "Remplacer", en: "Replace" },
  cancel: { fr: "Annuler", en: "Cancel" },
  close: { fr: "Fermer", en: "Close" },
  importNewer: {
    fr: "Ce fichier vient d'une version plus récente de Zero Emit. Recharge la page en ligne : le jeu proposera sa dernière version. Puis réessaie. Rien n'a changé ici.",
    en: "This file comes from a newer version of Zero Emit. Reload the page while online: the game will offer its latest version. Then try again. Nothing changed here.",
  },
  importInvalid: {
    fr: "Ce fichier n'est pas une progression Zero Emit, ou il a été modifié à la main. Rien n'a changé ici.",
    en: "This file is not a Zero Emit progress file, or it was edited by hand. Nothing changed here.",
  },
  importRefused: { fr: "Import impossible", en: "Cannot import" },
  importDone: { fr: "Progression importée : {what}.", en: "Progress imported: {what}." },
  updateReady: { fr: "Une nouvelle version du jeu est prête.", en: "A new version of the game is ready." },
  updateApply: { fr: "Recharger", en: "Reload" },
  otherTab: { fr: "Progression mise à jour depuis un autre onglet.", en: "Progress updated from another tab." },
} satisfies Dict;

export type UiKey = keyof typeof UI;

export function t(lang: Lang, key: UiKey, vars: Record<string, string | number> = {}): string {
  return UI[key][lang].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

/** "{n} levels certified", with French's singular for 0 and 1. */
export function levelsCertified(lang: Lang, n: number): string {
  const one = lang === "fr" ? n < 2 : n === 1;
  return t(lang, one ? "levelsCertifiedOne" : "levelsCertifiedMany", { n });
}

export const POLLUTANT_NAMES: Record<Pollutant, { fr: string; en: string }> = {
  oil: { fr: "hydrocarbures", en: "oil" },
  metals: { fr: "métaux lourds", en: "heavy metals" },
  plastics: { fr: "microplastiques", en: "microplastics" },
  solvents: { fr: "solvants", en: "solvents" },
  forever: { fr: "polluants éternels", en: "forever chemicals" },
};

export const TERRAIN_NAMES: Record<Terrain, { fr: string; en: string }> = {
  sand: { fr: "sable", en: "sand" },
  clay: { fr: "argile", en: "clay" },
  rock: { fr: "roche", en: "rock" },
  marsh: { fr: "marais", en: "marsh" },
  urban: { fr: "urbain", en: "urban" },
};

/** Story scale of an act (docs/06-curriculum.md), named on the rail. */
export const ACT_SCALES: Record<number, { fr: string; en: string }> = {
  1: { fr: "la parcelle", en: "the plot" },
  2: { fr: "la parcelle", en: "the plot" },
  3: { fr: "la parcelle", en: "the plot" },
  4: { fr: "la vallée", en: "the valley" },
  5: { fr: "la vallée", en: "the valley" },
  6: { fr: "la région", en: "the region" },
  7: { fr: "la région", en: "the region" },
  8: { fr: "le pays", en: "the country" },
  9: { fr: "le continent", en: "the continent" },
  10: { fr: "la source", en: "the source" },
};

export const ACT_TITLES: Record<number, { fr: string; en: string }> = {
  1: { fr: "Lire la carte", en: "Read the map" },
  2: { fr: "Les tuiles en mouvement", en: "Tiles on the move" },
  3: { fr: "Trier et assembler", en: "Sort and assemble" },
  4: { fr: "Les stations", en: "The stations" },
  5: { fr: "La chaîne de traitement", en: "The treatment chain" },
  6: { fr: "Sur le terrain", en: "In the field" },
  7: { fr: "Kits scellés et certificats", en: "Sealed kits and certificates" },
  8: { fr: "Le centre régional", en: "The regional centre" },
  9: { fr: "La flotte mondiale", en: "The global fleet" },
  10: { fr: "La source", en: "The source" },
};
