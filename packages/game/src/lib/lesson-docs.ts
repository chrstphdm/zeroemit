import type { Lang } from "@zeroemit/levels";

// The pack owns the destinations. Give each section a short, readable link
// in the briefing, keeping the spelling of identifiers in both languages.
const topics: Record<string, string | Record<Lang, string>> = {
  "script#strings": { fr: "Guillemets et interpolation", en: "Quotes and interpolation" },
  "script#maps": { fr: "Lire une map", en: "Reading a map" },
  "reference/stdlib-types/map#containskey-key-k----boolean": "Map.containsKey",
  "script#conditional-execution": { fr: "Conditions et if/else", en: "Conditions and if/else" },
  "reference/stdlib-types/map#values---bagv": "Map.values",
  "reference/stdlib-types/iterable#sum---e": "sum",
  "reference/stdlib-types/iterable#findall-condition-e---boolean----iterablee": "findAll",
  "reference/stdlib-types/iterable#groupby-transform-e---k----mapkiterablee": "groupBy",
  "script#closures": { fr: "Paramètres de each", en: "Parameters of each" },
  "working-with-files#retrieving-files": { fr: "Chemin avec file", en: "Paths with file" },
  "strict-syntax#for-and-while-loops": { fr: "Boucles en syntaxe stricte", en: "Loops in strict syntax" },
  "strict-syntax#switch-statements": { fr: "Remplacer switch", en: "Replacing switch" },
  "strict-syntax#implicit-closure-parameter": { fr: "Paramètre implicite it", en: "Implicit parameter it" },
  "reference/stdlib-types/path#basename-string": "Path.baseName",
  "workflow#calling-processes-and-workflows": { fr: "Appeler un processus", en: "Calling a process" },
  "process#input-tuples-tuple": { fr: "Entrées tuple", en: "Tuple inputs" },
  "reference/process/directives/max-forks#usage": "maxForks",
  "process#naming-outputs": { fr: "Sorties nommées avec emit", en: "Naming outputs with emit" },
  "workflow#channels-and-values": { fr: "Canaux et valeurs", en: "Channels and values" },
  "process#output-files-path": { fr: "Fichiers en sortie avec path", en: "File outputs with path" },
  "cache-and-resume#work-directory": { fr: "Reprise et dossier work", en: "Resuming from work" },
  "process#input-files-path": { fr: "Fichiers en entrée avec path", en: "File inputs with path" },
  "process#multiple-inputs": { fr: "Processus à plusieurs entrées", en: "Multiple process inputs" },
  "process#multiple-input-files": { fr: "Listes de fichiers en entrée", en: "Multiple input files" },
  "typed-parameters#default-and-required-parameters": { fr: "Paramètres par défaut", en: "Default parameters" },
  "workflow#takes-and-emits": { fr: "Workflow · take et emit", en: "Workflow · take and emit" },
  "reference/syntax#index-expression": { fr: "Indexation", en: "Indexing" },
  "reference/syntax#binary-expressions": { fr: "Opérateurs de comparaison", en: "Comparison operators" },
  "reference/stdlib-namespaces/channel#frompath": "channel.fromPath",
  "reference/stdlib-namespaces/channel#fromlist": "channel.fromList",
  "reference/stdlib-namespaces/channel#of": "channel.of",
  "reference/stdlib-namespaces/channel#fromfilepairs": "channel.fromFilePairs",
  "reference/operator#map": "map",
  "reference/operator#mix": "mix",
  "reference/operator#view": "view",
  "reference/operator#filter": "filter",
  "reference/operator#splitcsv": "splitCsv",
  "reference/operator#branch": "branch",
  "reference/operator#join": "join",
  "reference/operator#grouptuple": "groupTuple",
  "reference/operator#combine": "combine",
  "reference/operator#tolist": "toList",
  "reference/operator#collect": "collect",
  "reference/operator#flatten": "flatten",
  "reference/operator#first": "first",
  "reference/operator#take": "take",
};

export function lessonTopic(url: string, lang: Lang): string {
  const section = url.replace("https://docs.seqera.io/nextflow/", "");
  const topic = topics[section];
  return typeof topic === "string" ? topic : topic?.[lang] ?? section;
}
