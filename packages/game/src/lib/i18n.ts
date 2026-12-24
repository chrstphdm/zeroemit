/**
 * Interface texts, in French and English. Level texts come from the level
 * files (`fr`/`en` fields); names of pollutants and terrains follow the
 * glossary of docs/02-univers.md.
 */
import type { Lang, Level, Pollutant, Terrain } from "@zeroemit/levels";
import { FIELD_PLASTICS_LIMIT } from "@zeroemit/stations";

export type { Lang };

type Dict = Record<string, { fr: string; en: string }>;

const UI = {
  missionTab: { fr: "Mission", en: "Mission" },
  resultsTab: { fr: "Résultats", en: "Results" },
  plotTab: { fr: "Parcelle", en: "Plot" },
  helpTab: { fr: "Aide", en: "Help" },
  seeChecks: { fr: "Voir les critères", en: "View criteria" },
  editWorkflow: { fr: "Aller au workflow", en: "Go to workflow" },
  staleRun: { fr: "Code modifié · relance pour le vérifier.", en: "Code changed · run again to check it." },
  previousConsole: { fr: "Console · dernier lancement", en: "Console · last run" },
  checkCode: { fr: "Corrige le code avant de vérifier la sortie.", en: "Fix the code before checking the output." },
  showError: { fr: "Voir l’erreur", en: "Show error" },
  nextHint: { fr: "Ouvrir l’indice {n}", en: "Reveal hint {n}" },
  freeHelp: { fr: "La documentation et la relecture des indices sont gratuites.", en: "Reading the docs and revisiting hints costs no points." },
  graphView: { fr: "Vue graphe", en: "Graph view" },
  savedScore: { fr: "Meilleur score", en: "Best score" },
  unverified: { fr: "en attente", en: "pending" },
  music: { fr: "Musique", en: "Music" },
  volume: { fr: "Volume de la musique", en: "Music volume" },
  beta: { fr: "Bêta", en: "Beta" },
  home: { fr: "ZE · Accueil de Zero Emit", en: "ZE · Zero Emit home" },
  prologue: { fr: "Prologue", en: "Prologue" },
  scrollStory: { fr: "Faire défiler", en: "Scroll" },
  scrollPlay: { fr: "Défiler pour jouer", en: "Scroll to play" },
  demo: { fr: "Un essai au tamis", en: "Testing the sieve" },
  demoSource: { fr: "Deux sols à comparer", en: "Compare two soils" },
  demoTiles: { fr: "Choisir un sol", en: "Choose a soil" },
  demoInput: { fr: "Prélèvement", en: "Sample" },
  demoTask: { fr: "Tamis", en: "Sieve" },
  demoOutput: { fr: "Mesure", en: "Reading" },
  demoAmount: { fr: "Plastique restant", en: "Plastic left" },
  demoUnits: { fr: "{n} unités sur {total}", en: "{n} of {total} units" },
  demoSteps: { fr: "Suivre un prélèvement", en: "Follow a sample" },
  demoRead: { fr: "L’équipe a prélevé du sable et de l’argile. Les deux contiennent autant de plastique au départ.", en: "The crew collected sand and clay. Both samples start with the same amount of plastic." },
  demoSieve: { fr: "Le tamis retient les gros morceaux. Les petits passent entre les mailles.", en: "The sieve catches larger pieces. Smaller ones slip through the mesh." },
  demoView: { fr: "Après un passage, dans quel sol reste-t-il le plus de plastique ?", en: "After one pass, which soil still contains more plastic?" },
  demoError: { fr: "Exemple indisponible. Tu peux continuer à jouer.", en: "Example unavailable. You can still play." },
  welcomeOil: { fr: "{n} unités d’huile", en: "{n} units of oil" },
  welcomeTile: { fr: "Tuile {id}", en: "Tile {id}" },
  welcomeStart: { fr: "Commencer", en: "Start" },
  welcomeResume: { fr: "Reprendre", en: "Resume" },
  welcomeSaved: { fr: "Progression enregistrée dans ce navigateur.", en: "Progress saved in this browser." },
  campaign: { fr: "Carte", en: "Map" },
  valley: { fr: "La vallée", en: "The valley" },
  missionsDone: { fr: "missions terminées", en: "missions complete" },
  locate: { fr: "Retrouver ma position", en: "Find my position" },
  mapHere: { fr: "Tu es ici", en: "You are here" },
  acts: { fr: "Actes", en: "Acts" },
  actEnd: { fr: "Fin de l’acte", en: "End of act" },
  opening: { fr: "Ouverture", en: "Opening" },
  closing: { fr: "Clôture", en: "Closing" },
  backToGame: { fr: "Retour au jeu", en: "Back to the game" },
  viewMission: { fr: "Voir la mission", en: "View mission" },
  oneCriterion: { fr: "1 critère", en: "1 criterion" },
  criteria: { fr: "{n} critères", en: "{n} criteria" },
  oneCheckPassed: { fr: "1/{all} validée", en: "1/{all} passed" },
  checkProgress: { fr: "{ok}/{all} validées", en: "{ok}/{all} passed" },
  replayPending: { fr: "Rejeu en cours", en: "Replay in progress" },
  skipStory: { fr: "Passer", en: "Skip" },
  rereadStory: { fr: "Relire", en: "Read again" },
  act: { fr: "Acte", en: "Act" },
  levels: { fr: "Niveaux", en: "Levels" },
  actLocked: { fr: "En chantier", en: "Under construction" },
  epilogue: { fr: "Épilogue", en: "Epilogue" },
  stateDone: { fr: "certifié", en: "certified" },
  certifiedOne: { fr: "certifié", en: "certified" },
  certifiedMany: { fr: "certifiés", en: "certified" },
  stateOpen: { fr: "ouvert", en: "open" },
  stateLocked: { fr: "verrouillé", en: "locked" },
  goal: { fr: "Objectif", en: "Goal" },
  hint: { fr: "Indice", en: "Hint" },
  hintsDone: { fr: "Indices", en: "Hints" },
  hintNumber: { fr: "Indice {n}", en: "Hint {n}" },
  hintCost: { fr: "coûte {pct} du score local", en: "costs {pct} of the local score" },
  hintAll: { fr: "Tous les indices sont ouverts", en: "All hints are open" },
  hintClose: { fr: "Fermer les indices", en: "Close the hints" },
  run: { fr: "Lancer", en: "Run" },
  running: { fr: "Lancement…", en: "Running…" },
  rerun: { fr: "Relancer", en: "Run again" },
  solution: { fr: "Solution · 0 pt", en: "Solution · 0 pts" },
  solutionHelp: {
    fr: "Remplir et lancer la solution. Ce niveau vaudra 0 point, même après réinitialisation.",
    en: "Fill in and run the solution. This level will earn 0 points, even after a reset.",
  },
  solutionNote: {
    fr: "Solution utilisée. Ce niveau reste à 0 point pour les prochains essais.",
    en: "Solution used. Future attempts at this level will also earn 0 points.",
  },
  resetShort: { fr: "Réinitialiser", en: "Reset code" },
  reset: { fr: "Remettre le code de départ", en: "Restore the starter code" },
  resetConfirm: {
    fr: "Remettre le code de départ ? Ton code actuel sera perdu (les indices déjà ouverts restent comptés).",
    en: "Restore the starter code? Your current code will be lost (hints already opened still count).",
  },
  editor: { fr: "Éditeur, main.nf", en: "Editor, main.nf" },
  openFile: { fr: "Fichier affiché", en: "Displayed file" },
  profileEditor: { fr: "Éditeur, nextflow.config", en: "Editor, nextflow.config" },
  rawText: { fr: "Texte brut", en: "Raw text" },
  dataTable: { fr: "Tableau", en: "Table" },
  taskFiles: { fr: "{n} fichiers · un par tâche", en: "{n} files · one per task" },
  fieldRoute: { fr: "Tamis au-delà de {n} unités de plastique", en: "Sieve above {n} units of plastic" },
  readOnly: { fr: "Lecture seule", en: "Read only" },
  queueBudget: {
    fr: "{count} tâches en {seconds} s simulées, {limit} places et {budget} secondes-cœur au plus",
    en: "{count} tasks in {seconds} simulated seconds, at most {limit} slots and {budget} core-seconds",
  },
  queueOversized: {
    fr: "Le profil autorise {n} places, même si le pic est plus bas. Limite executor.queueSize à {limit} au maximum.",
    en: "The profile allows {n} slots even if fewer were used. Set executor.queueSize to at most {limit}.",
  },
  queueUncapped: {
    fr: "Fixe executor.queueSize entre 1 et {limit}. Sans réglage ou avec 0, la file n’a pas de plafond explicite.",
    en: "Set executor.queueSize between 1 and {limit}. Omitting it or using 0 sets no explicit limit.",
  },
  queueCost: { fr: "Coût simulé · {n} secondes-cœur", en: "Simulated cost · {n} core-seconds" },
  queueWindow: {
    fr: "{count} tâches en {seconds} s simulées avec {limit} places au plus",
    en: "{count} tasks in {seconds} simulated seconds with at most {limit} slots",
  },
  taskRetry: { fr: "Relancer {name} avec la mémoire demandée", en: "Retry {name} with the requested memory" },
  taskRequest: { fr: "Cœurs, mémoire, temps et file demandés par {name}", en: "Cores, memory, time and queue requested by {name}" },
  profileResources: { fr: "Réserver les ressources dans le profil uniquement", en: "Request resources in the profile only" },
  profileRule: { fr: "SLURM avec le profil, exécution locale par défaut", en: "SLURM with the profile, local by default" },
  queueResult: {
    fr: "File simulée · {tasks} tâches · {peak} en parallèle au maximum · {seconds} s",
    en: "Simulated queue · {tasks} tasks · up to {peak} at once · {seconds} s",
  },
  queueError: {
    fr: "Vérifie l’exécuteur du profil et les ressources demandées dans la file simulée.",
    en: "Check the profile’s executor and the resources requested in the simulated queue.",
  },
  wordWrap: { fr: "Retour visuel à la ligne", en: "Word wrap" },
  findInFile: { fr: "Rechercher dans le fichier", en: "Find in file" },
  findMode: { fr: "Mode de navigation", en: "Navigation mode" },
  findText: { fr: "Texte", en: "Text" },
  findLine: { fr: "Ligne", en: "Line" },
  findSymbol: { fr: "Définition", en: "Definition" },
  findBack: { fr: "Revenir à l’appel", en: "Back to call" },
  findMissing: { fr: "Aucune définition locale pour ce nom. Place le curseur sur un appel et appuie sur F12.", en: "No local definition for this name. Place the cursor on a call and press F12." },
  findNone: { fr: "Aucun résultat", en: "No matches" },
  findPrevious: { fr: "Occurrence précédente", en: "Previous match" },
  findNext: { fr: "Occurrence suivante", en: "Next match" },
  findGo: { fr: "Aller à la sélection", en: "Go to selection" },
  editorHelp: {
    fr: "Ctrl+Entrée (⌘+Entrée sur Mac) lance le code. Alt+Z active ou désactive le retour visuel à la ligne. Ctrl+F (⌘+F sur Mac) recherche dans le fichier. Ctrl+G atteint une ligne. F12 ouvre la définition, Alt+← revient à l’appel. Échap puis Tab pour sortir de l'éditeur.",
    en: "Ctrl+Enter (⌘+Enter on Mac) runs the code. Alt+Z toggles word wrap. Ctrl+F (⌘+F on Mac) finds text. Ctrl+G goes to a line. F12 opens a definition, Alt+← goes back. Escape then Tab to leave the editor.",
  },
  plot: { fr: "La parcelle", en: "The plot" },
  plotHelp: { fr: "Les relevés du niveau. Survole une tuile pour le détail.", en: "This level's readings. Hover a tile for the detail." },
  tile: { fr: "tuile", en: "tile" },
  tiles: { fr: "tuiles", en: "tiles" },
  legend: { fr: "Légende des polluants", en: "Pollutant key" },
  units: { fr: "unités", en: "units" },
  cellUnit: { fr: "Jusqu’à 5 unités par case", en: "Up to 5 units per cell" },
  noPollutant: { fr: "aucun polluant relevé", en: "no pollutant recorded" },
  plotUnits: { fr: "unités de pollution", en: "pollution units" },
  plotZone: { fr: "Zone {z}", en: "Zone {z}" },
  plotTotal: { fr: "total {n}", en: "total {n}" },
  oilTruck: { fr: "Camion au-delà de {n} unités d’huile", en: "Truck visits above {n} units of oil" },
  detour: { fr: "Sentier dévié au-delà de {n} unités au total par tuile", en: "Path diverted above {n} units in total per tile" },
  totalRoute: { fr: "Priorité au-delà de {n} unités au total par tuile", en: "Priority above {n} units in total per tile" },
  sieveFollowUp: { fr: "Revoir les tuiles avec plus de {n} unités de plastique après tamisage", en: "Revisit tiles with more than {n} units of plastic after sieving" },
  oilTarget: { fr: "Cible du traitement · {n} unités d’huile", en: "Treatment target · {n} units of oil" },
  pollutantCap: { fr: "Après traitement, {n} unités maximum par polluant", en: "After treatment, at most {n} units per pollutant" },
  sieveRoute: { fr: "{budget} passages au-delà de {n} unités de plastique", en: "{budget} stops above {n} units of plastic" },
  plotCleaned: { fr: "Parcelle dépolluée.", en: "Plot cleaned up." },
  console: { fr: "Console", en: "Console" },
  layout: { fr: "Disposition des panneaux", en: "Panel layout" },
  levelList: { fr: "Liste des niveaux", en: "Level list" },
  missionPanel: { fr: "Mission et résultats", en: "Mission and results" },
  hidePanel: { fr: "Masquer · {panel}", en: "Hide · {panel}" },
  showPanel: { fr: "Afficher · {panel}", en: "Show · {panel}" },
  consoleResize: { fr: "Hauteur de la console", en: "Console height" },
  consoleTaller: { fr: "Agrandir la console", en: "Make the console taller" },
  consoleSmaller: { fr: "Console à sa hauteur par défaut", en: "Console back to its default height" },
  consoleResizeHelp: {
    fr: "Glisser pour changer la hauteur ; flèches haut et bas au clavier ; double-clic pour revenir à la hauteur par défaut",
    en: "Drag to change the height; up and down arrows from the keyboard; double-click for the default height",
  },
  consoleEmpty: { fr: "Lance le code : sa sortie s'affiche ici.", en: "Run the code: its output shows here." },
  consolePending: { fr: "En attente de la première sortie enregistrée.", en: "Waiting for the first recorded output." },
  practiceNote: { fr: "Lignes correctes.", en: "Correct output." },
  consolePartial: { fr: "Chronologie incomplète : seules les sorties observées sont rejouées.", en: "Incomplete timeline: only observed output is replayed." },
  consoleFull: { fr: "Résultat complet hors rejeu", en: "Full result outside replay" },
  consoleNothing: { fr: "Le code n'a rien affiché.", en: "The code printed nothing." },
  channelSpelling: {
    fr: "Vérifie l’orthographe. Voulais-tu écrire `{name}` ?",
    en: "Check the spelling. Did you mean `{name}`?",
  },
  channelUnknown: {
    fr: "Le jeu ne reconnaît pas ce nom. Compare-le aux exemples de la mission, majuscules comprises.",
    en: "The game doesn’t recognize this name. Check it against the mission examples, including capitalization.",
  },
  emptyPathSource: {
    fr: "Dans le Flux, `fromPath` n’émet aucun chemin (ligne {line}). Compare le dossier et le motif aux fichiers de la mission.",
    en: "In Flow, `fromPath` emits no paths (line {line}). Compare the folder and pattern with the mission files.",
  },
  emptyTaskSource: {
    fr: "Dans le Flux, `fromPath` n’émet aucun chemin (ligne {line}). Compare le motif aux fichiers de la mission. Combien de tâches prévois-tu avec cette entrée ?",
    en: "In Flow, `fromPath` emits no paths (line {line}). Compare the pattern with the mission files. How many tasks do you expect with this input?",
  },
  emptyFilter: {
    fr: "Dans le Flux, `filter` écarte toutes les entrées (ligne {line}, {n} → 0). Compare un jeton écarté à la condition.",
    en: "In Flow, `filter` drops every input (line {line}, {n} → 0). Compare a discarded token with the condition.",
  },
  emptyMap: {
    fr: "Dans le Flux, examine un jeton écarté par `map` (ligne {line}, {n} → 0). La closure renvoie toujours `null`, que `map` n’émet pas.",
    en: "In Flow, inspect a token discarded by `map` (line {line}, {n} → 0). The closure always returns `null`, which `map` skips.",
  },
  emptyCsvMap: {
    fr: "Dans le Flux, `map` écarte chaque résultat `null` (ligne {line}, {n} → 0). Examine un jeton écarté. Si tu lis une colonne, compare son nom à l’en-tête du CSV.",
    en: "In Flow, `map` skips each `null` result (line {line}, {n} → 0). Inspect a discarded token. If you read a column, check its name against the CSV header.",
  },
  channelNoView: {
    fr: "Des jetons arrivent au bout du Flux sans affichage. Pour les lire dans la console, relie `view` au canal à observer.",
    en: "Tokens reach the end of Flow without being printed. To see them in the console, connect `view` to the channel you want to inspect.",
  },
  checks: { fr: "Vérifications", en: "Checks" },
  checksPending: { fr: "pas encore lancé", en: "not run yet" },
  expected: { fr: "Sortie attendue", en: "Expected output" },
  expectedStdout: { fr: "Dans la console, dans cet ordre", en: "In the console, in this order" },
  expectedStdoutAny: { fr: "Dans la console, dans n'importe quel ordre", en: "In the console, in any order" },
  expectedView: { fr: "Affiché par `view`, dans cet ordre", en: "Shown by `view`, in this order" },
  expectedViewAny: { fr: "Affiché par `view`, dans n'importe quel ordre", en: "Shown by `view`, in any order" },
  expectedOne: { fr: "1/{all} juste", en: "1/{all} right" },
  expectedCount: { fr: "{ok}/{all} justes", en: "{ok}/{all} right" },
  lineRight: { fr: "juste :", en: "right:" },
  lineWrong: { fr: "fausse :", en: "wrong:" },
  lineGot: { fr: "obtenu :", en: "got:" },
  lineShort: { fr: "la ligne s'arrête là", en: "the line stops here" },
  extraOne: { fr: "1 ligne obtenue en trop, à voir dans la console", en: "1 extra line, see the console" },
  extraMany: { fr: "{n} lignes obtenues en trop, à voir dans la console", en: "{n} extra lines, see the console" },
  checkExtraTile: { fr: "{title} · ajout de {tile}", en: "{title} · {tile} added" },
  checkDefaultView: { fr: "Sortie de `view` sans options de lancement", en: "`view` output without launch options" },
  checkLaunchView: { fr: "Sortie de `view` avec `{options}`", en: "`view` output with `{options}`" },
  checkMatchKey: { fr: "Une correspondance par identifiant commun aux deux fichiers", en: "One match per ID shared by both files" },
  checkUses: { fr: "Le code appelle `{op}`", en: "The code calls `{op}`" },
  checkNotUses: { fr: "Le code n'utilise pas `{op}`", en: "The code does not use `{op}`" },
  checkExitSuccess: { fr: "Le lancement se termine sans erreur", en: "The run ends without an error" },
  checkExitError: { fr: "Le lancement se termine en erreur", en: "The run ends in an error" },
  workTitle: { fr: "Répertoires work simulés", en: "Simulated work directories" },
  workExplanation: { fr: "Instantanés des commandes virtuelles réellement soumises. Pas de fichiers shell ni de chemins Nextflow natifs.", en: "Snapshots of virtual commands actually submitted. Not native Nextflow shell files or paths." },
  workInput: { fr: "Entrée", en: "Input" },
  workStaged: { fr: "Fichiers préparés pour la tâche", en: "Staged files" },
  workSuccess: { fr: "Terminée", en: "Completed" },
  workFailure: { fr: "Échec", en: "Failed" },
  workUnsupported: { fr: "Non pris en charge", en: "Unsupported" },
  workUnavailable: { fr: "Information non disponible", en: "Information unavailable" },
  workEmpty: { fr: "Fichier vide", en: "Empty file" },
  checkTaskLink: { fr: "{n} fichiers de `{from}` reçus par `{to}`", en: "{n} files from `{from}` received by `{to}`" },
  compostStock: { fr: "Compost produit", en: "Compost produced" },
  residualSludge: { fr: "Boues restantes", en: "Remaining sludge" },
  checkZeroEmit: { fr: "Aucun résidu à évacuer · {n} unités maximum par polluant et par site · {cost} crédits maximum", en: "No waste to haul away · At most {n} units per pollutant per site · At most {cost} credits" },
  unverifiableBudget: { fr: "Bilan impossible à vérifier. Compare le nom JSON après --out avec la sortie déclarée, puis vérifie la provenance des ressources.", en: "Cannot verify the report. Compare the JSON filename after --out with the declared output, then check where the resources came from." },
  checkTreatmentBudget: { fr: "Toutes les tuiles à ≤ {n} par polluant, coût ≤ {cost}", en: "Every tile at ≤ {n} per pollutant, cost ≤ {cost}" },
  budgetObserved: { fr: "Coût : {cost} · Traitées : {covered}/{total} · Pollution restante : {remaining} · Résidus : {residues}", en: "Cost: {cost} · Treated: {covered}/{total} · Remaining pollution: {remaining} · Residues: {residues}" },
  checkSharedResource: { fr: "Une culture et un seuil partagés par {n} tâches", en: "One culture and threshold shared by {n} tasks" },
  checkTaskResources: { fr: "{n} boudins fabriqués et consommés une seule fois", en: "{n} booms made and consumed once" },
  checkTaskConcurrency: { fr: "Règle `maxForks` à {n} pour `{name}`", en: "Set `maxForks` to {n} for `{name}`" },
  taskPeak: { fr: "Pic simulé : {n}", en: "Simulated peak: {n}" },
  taskCompleted: { fr: "terminées", en: "completed" },
  residueStock: { fr: "Boues collectées", en: "Collected sludge" },
  residueUnits: { fr: "unités du modèle", en: "model units" },
  checkTaskOutputs: { fr: "Fichiers produits : `{name}` ({n} attendus)", en: "Produced files: `{name}` ({n} expected)" },
  checkUnsupported: { fr: "Vérification pas encore prise en charge dans le navigateur", en: "Check not supported in the browser yet" },
  lineMissing: { fr: "absente", en: "missing" },
  passed: { fr: "réussie", en: "passed" },
  failed: { fr: "échouée", en: "failed" },
  viewClosure: {
    fr: "Après `view`, remplace les parenthèses par des accolades `{ }` autour du bloc (closure).",
    en: "After `view`, replace the parentheses with braces `{ }` around the block (closure).",
  },
  lintErrors: { fr: "Le code ne compile pas : corrige l'erreur soulignée.", en: "The code does not compile: fix the underlined error." },
  processOutput: {
    fr: "Dans le jeu, garde le résultat de l’appel dans une variable. Lis la sortie sur cette variable, par exemple `result.view()` ou `result.treated.view()` si la sortie se nomme `treated`. Appelle le processus une seule fois.",
    en: "In the game, store the result of the call in a variable. Read the output from that variable, for example `result.view()` or `result.treated.view()` for an output named `treated`. Call the process only once.",
  },
  maxForksLiteral: {
    fr: "Dans le simulateur, écris directement un entier positif après `maxForks`, sans calcul. Relance pour vérifier le pic de tâches simultanées.",
    en: "In the simulator, write a positive whole number directly after `maxForks`, without a calculation. Run again to check the peak number of concurrent tasks.",
  },
  sharedThreshold: {
    fr: "Le simulateur attend un canal pour `threshold`. Au départ, `channel.value` partage le seuil connu. `first()` lit la première référence de culture émise.",
    en: "The simulator expects a channel for `threshold`. In the starter code, `channel.value` shares a known threshold. `first()` reads the first culture ID emitted.",
  },
  pathInterpolation: {
    fr: "Dans la commande du tamis, le simulateur ne lit pas `.name`. Quel paramètre `path` désigne déjà le fichier de cette tâche ?",
    en: "The simulator cannot read `.name` in the sieve command. Which `path` input already points to this task’s file?",
  },
  taskOutputFile: {
    fr: "Le tamis a tourné. Compare le fichier écrit après `--out` avec le nom déclaré dans `output:`. Nextflow cherche ce nom dans le dossier de chaque tâche.",
    en: "The sieve ran. Compare the filename after `--out` with the one declared in `output:`. Nextflow looks for that name in each task directory.",
  },
  taskInputFile: {
    fr: "Ouvre le dossier `work` de la tâche en échec. Compare le fichier demandé dans `.command.sh` aux fichiers reçus par cette tâche.",
    en: "Open the failed task’s `work` directory. Compare the file requested in `.command.sh` with the files staged for this task.",
  },
  collectPaths: {
    fr: "Le simulateur attend un seul paramètre dans la closure de `collect`. Dans le code de départ, `map` extrait déjà le chemin de chaque tuple de `absorbed.residue`.",
    en: "The simulator expects one parameter in the `collect` closure. In the starter code, `map` already extracts the path from each tuple in `absorbed.residue`.",
  },
  moduleSuffix: {
    fr: "Le fichier fourni s’appelle `modules/sieve.nf`. Dans le jeu, écris son chemin sans le suffixe `.nf` dans `include`. Garde tes modifications dans `prepare`.",
    en: "The supplied file is named `modules/sieve.nf`. In the game, omit the `.nf` suffix from its path in `include`. Keep your edits to `prepare`.",
  },
  missingModule: {
    fr: "Ce module ne fait pas partie des fichiers fournis. Vérifie le dossier et le nom du module dans `include`.",
    en: "This module is missing from the supplied files. Check the directory and module name in `include`.",
  },
  pathInsteadOfTuple: {
    fr: "Le processus reçoit un chemin seul. Dans le Flux, cherche le tuple attendu par `input` avec la fiche puis le chemin.",
    en: "Received a path on its own. In Flow, find the tuple declared in `input` with the metadata map first and the path second.",
  },
  unsupported: {
    fr: "Le simulateur ne prend pas en charge cette écriture. Compare cette écriture au code de départ et aux exemples du briefing.",
    en: "The simulator cannot run this form. Compare this form with the starter code and the examples in the briefing.",
  },
  unsupportedNull: {
    fr: "Une des valeurs vaut `null`. Souvent, elle vient d'une clé mal orthographiée : `r.title` au lieu de `r.tile` rend `null`, sans erreur. Vérifie les noms à la ligne {line}.",
    en: "One of the values is `null`. It often comes from a misspelt key: `r.title` instead of `r.tile` gives `null`, without an error. Check the names on line {line}.",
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
    fr: "Chaque indice ouvert réduit le score. Ton programme reste sur cet appareil.",
    en: "Each hint you open reduces your score. Your program stays on this device.",
  },
  next: { fr: "Niveau suivant", en: "Next level" },
  investigationEnd: { fr: "Enquête terminée.", en: "Investigation complete." },
  missionsLeft: { fr: "Il reste {n} missions.", en: "{n} missions left." },
  oneLeft: { fr: "Il reste une mission.", en: "One mission left." },
  resumeMissing: { fr: "Reprendre au niveau", en: "Resume at level" },
  campaignEnd: {
    fr: "Fin de la campagne. Tu peux rejouer les missions depuis la carte.",
    en: "End of the campaign. You can replay missions from the map.",
  },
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
  flowPlan: { fr: "Lance pour suivre les jetons", en: "Run to follow the tokens" },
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
  flowDetails: { fr: "Afficher les détails du flux", en: "Show flow details" },
  flowGroup: { fr: "{n} jetons · exemple", en: "{n} tokens · example" },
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
  evPrintln: { fr: "`println` écrit à partir de la ligne {n} de la console", en: "`println` prints from console line {n}" },
  evClose: { fr: "Un lien est fermé.", en: "A link closes." },
  evView: { fr: "`view` affiche la ligne {n} de la console", en: "`view` prints line {n} of the console" },
  evError: { fr: "Erreur : {msg}", en: "Error: {msg}" },
  "discard-filter": { fr: "`filter` écarte {value} : la condition est fausse", en: "`filter` drops {value}: the condition is false" },
  "discard-map-null": { fr: "`map` rend `null` pour {value} : rien n'est émis", en: "`map` returns `null` for {value}: nothing is emitted" },
  "discard-join-unmatched": { fr: "`join` abandonne {value} : aucun partenaire avec la même clé", en: "`join` drops {value}: no partner with the same key" },
  "discard-branch-none": { fr: "`branch` écarte {value} : aucune étiquette ne convient", en: "`branch` drops {value}: no label matches" },
  "discard-group-incomplete": { fr: "`groupTuple` abandonne {value} : son groupe n'a pas atteint `size`", en: "`groupTuple` drops {value}: its group never reached `size`" },
  "discard-combine-unmatched": { fr: "`combine` abandonne {value} : aucun élément de l'autre channel avec la même clé", en: "`combine` drops {value}: no item of the other channel has the same key" },
  "discard-merge-unmatched": { fr: "`merge` abandonne {value} : l'autre channel a moins d'éléments", en: "`merge` drops {value}: the other channel has fewer items" },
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

/** Only show a rule when the mission actually uses it. The map alone cannot tell
 * a dispatch priority from a treatment target or a limit on the result. */
export function routeNote(lang: Lang, level: Pick<Level, "id" | "map" | "launch" | "checks">): string | null {
  const n = level.map.threshold;
  switch (level.id) {
    case "a-tile-reading":
    case "is-it-polluted":
      return t(lang, "oilTruck", { n });
    case "sort-the-plot":
      return t(lang, "detour", { n });
    case "skip-clean-tiles":
      return t(lang, "totalRoute", { n });
    case "mill-dispatch":
      return t(lang, "fieldRoute", { n: FIELD_PLASTICS_LIMIT });
    case "first-treatment":
      return t(lang, "sieveFollowUp", { n });
    case "share-the-culture": {
      // The target the stations receive, checked by `shared_resource`, not the map's.
      const target = level.checks.flatMap((c) => ("shared_resource" in c ? [c.shared_resource.threshold] : []))[0];
      return target === undefined ? null : t(lang, "oilTarget", { n: target });
    }
    case "zero-emit-valley":
    case "choose-treatment": {
      // The limit on the result, checked by `treatment_budget`, not the map's.
      const cap = level.checks.flatMap((c) => ("treatment_budget" in c ? [c.treatment_budget.max_remaining] : []))[0];
      return cap === undefined ? null : t(lang, "pollutantCap", { n: cap });
    }
    case "sieve-on-demand": {
      const { threshold, budget } = level.launch?.params ?? {};
      return typeof threshold === "number" && typeof budget === "number"
        ? t(lang, "sieveRoute", { n: threshold, budget })
        : null;
    }
    default:
      return null;
  }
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
  8: { fr: "la rivière", en: "the river" },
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
