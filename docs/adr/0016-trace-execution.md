# 0016 — Trace d'exécution du simulateur

- Statut : accepté
- Date : 2026-12-09

## Contexte

L'écran de niveau (ADR 0015, `12-ecran-de-jeu.md`) rejoue le flux du pipeline du joueur : des jetons qui passent les opérateurs, sont écartés, s'attendent devant `join`, font la queue devant un process, puis tombent dans les bidons. L'ADR 0015 pose que ce flux est rejoué depuis le simulateur, jamais animé à la main.

Aujourd'hui, `run` (`packages/sim/src/run.ts`) ne rend que la sortie standard, les lignes de `view`, les diagnostics et l'erreur éventuelle. Le réseau (`runtime/dataflow.ts`) délivre les messages un par un, en tirant à chaque pas, avec la graine, un lien qui a un message en attente. L'ordre est donc défini, mais il n'est enregistré nulle part.

Il faut fixer ce que le simulateur enregistre, pour que l'interface n'invente rien et que le simulateur ne dépende pas de l'interface.

## Décision

**`run` rend une trace** (`RunResult.trace`) : le plan du réseau et la suite ordonnée des événements de ce lancement. C'est du JSON pur, transmissible tel quel depuis le Web Worker, sans classe ni référence circulaire.

### Le plan (`trace.graph`)

- **Nœuds** : sources (`channel.of`, `fromPath`…), opérateurs, process, et puits (`view` en bout de chaîne, sorties observées). Chaque nœud a :
  - un identifiant stable ;
  - son genre (`fromPath`, `filter`, `join`…) ;
  - sa position dans le script (ligne et colonne), pour surligner le code au survol ;
  - pour un process, son nom et son nombre de postes (`maxForks`, sinon la limite de l'exécuteur simulé).
- **Liens** : un lien par abonnement entre deux nœuds (avec le port d'entrée), et le nom du channel quand le code lui en donne un :
  - une variable (`tiles = …`) ;
  - `set { sorted }` ;
  - une branche (`sorted.oil`) ;
  - une sortie de process (`SEPARATE.out.sludge`).

### Les éléments

Chaque valeur qui circule a un identifiant. Chaque valeur émise par un nœud porte la liste de ses **parents**, ce qui rend la filiation explicite pour l'animation :

| Cas | Parents |
| --- | --- |
| `map` | 1 |
| `join` | 2 |
| `groupTuple`, `collect` | n |
| `splitCsv`, `flatten` | 1 parent pour plusieurs enfants |
| Sortie de process | Les entrées de la tâche |

Une valeur est enregistrée sous deux formes :
- **le texte qu'en donne Nextflow** (le même que `view`, chemins normalisés) ;
- **un instantané structuré** (listes, maps, chaînes, nombres, chemins marqués comme tels).

Le simulateur ne sait rien des tuiles. C'est le jeu qui reconnaît un chemin `map/tiles/A07.json` et va chercher la pollution dans les fichiers du niveau.

### Les événements (`trace.events`)

Ils sont dans l'ordre exact où le simulateur les a produits. Chaque événement porte `step`, son rang dans la trace.

| Événement | Sens |
| --- | --- |
| `emit` | Un nœud pose une valeur sur un lien |
| `deliver` | Le nœud cible prend la valeur |
| `discard` | Une valeur ne va pas plus loin, avec la raison : `filter`, `map-null` (un `map` qui rend `null`), `join-unmatched` (en fin de lancement, sans partenaire), `split-empty` (un fichier passé à `splitCsv` sans aucune ligne), `branch-none` (aucune étiquette de `branch` ne convient), `group-incomplete` (un groupe de `groupTuple` qui n'atteint pas `size`, sans `remainder`), `combine-unmatched` (un élément de `combine` sans partenaire de même clé), `merge-unmatched` (un élément de `merge` sans vis-à-vis : l'autre channel est plus court) |
| `view` | Une ligne affichée, avec son rang dans la sortie standard (la console et le flux se répondent) |
| `close` | Un lien est fermé |
| `task-submit`, `task-start`, `task-end` | Cycle d'une tâche (à partir de l'acte 4) : poste occupé, temps simulé, statut, code de sortie |
| `error` | L'erreur qui arrête le lancement, avec la position dans le script |

### Le temps

- **Les opérateurs ne prennent pas de temps.** Avant l'acte 4, la trace n'a que des rangs, pas de secondes. L'interface choisit le rythme de l'animation, et elle n'affiche pas d'horloge. Elle ne prétend pas savoir combien de temps prend un `filter`.
- **Les tâches portent un temps simulé** (`t`, en millisecondes simulées) : la durée de la station (glossaire de `02-univers.md`), et l'ordre de fin tiré avec la graine. C'est la seule horloge qu'on affiche, et elle est annoncée comme simulée.

### Garanties, vérifiées par des tests

- **Même script, mêmes fichiers, même graine, même trace.**
- **La trace est cohérente avec la sortie** : les événements `view` donnent exactement `viewLines`, dans le même ordre.
- **Bilan** : en fin de lancement, toute valeur émise a été délivrée, écartée, ou se trouve dans un puits. Rien ne disparaît sans événement.
- **La trace n'ajoute aucun comportement.** Les opérateurs restent ceux qui ont un cas de conformité, et la trace enregistre ce qu'ils font déjà.

### Taille

La trace est plafonnée (100 000 événements pour commencer). Au-delà, elle est tronquée et le signale, et l'interface passe à la vue agrégée prévue pour les actes 8 et 9. Ces actes auront leur propre ADR.

## Conséquences

- L'interface peut montrer, sans rien deviner :
  - les tuiles écartées ;
  - les attentes devant `join` ;
  - les fourches implicites, quand un channel est lu deux fois ;
  - les postes d'un process ;
  - le lien entre une ligne de console et son jeton.
- Le simulateur reste sans DOM et utilisable par la CLI et les tests.
- Chaque opérateur ajouté au simulateur doit déclarer ses parents et ses rejets. C'est une petite charge de plus par opérateur.
- La trace n'est pas comparée au vrai Nextflow, qui ne produit rien d'équivalent. Ce qu'on en compare passe par la sortie (`view`, fichiers), déjà couverte par la conformité.
- **Acte 1** (Groovy, sans channel) : la trace est vide. L'écran ne montre que la bande Départ et la console, et le flux apparaît à l'acte 2, quand « il y a 50 tuiles, pas une ». Le concept arrive avec son image.

## Options écartées

- **Animer à partir de la sortie standard seule** : on ne verrait ni les rejets, ni les attentes, ni la filiation. Il faudrait deviner, ce qu'interdit le principe 2 de `PRODUCT.md`.
- **Un état par pas (instantanés complets)** : trop gros, et redondant avec des événements qu'on peut rejouer.
- **Des durées inventées pour les opérateurs** : on afficherait une précision qui n'existe pas.
- **Un simulateur qui connaît les tuiles** : il mélangerait le langage et le jeu, et gênerait les packs qui n'utilisent pas la carte.

## Complément (2026-12-11, jalon 2, étape 6a)

`branch` est le premier opérateur à plusieurs sorties. Le plan disait déjà qu'un lien porte le nom de sa branche (`sorted.oil`), sans dire comment un élément choisit son lien. Ajouts, sans rien changer au reste :

- chaque lien porte **`output`**, la sortie du nœud qu'il lit (`branch` : une par étiquette, dans l'ordre des étiquettes ; 0 partout ailleurs) ;
- chaque `emit` porte aussi **`output`** : l'élément part sur les liens qui lisent cette sortie, et seulement sur eux ;
- deux motifs de rejet s'ajoutent à la liste : **`split-empty`** (déjà là, un fichier qui ne donne aucune ligne à `splitCsv`) et **`branch-none`** (aucune étiquette ne convient : `BranchOp` ne l'émet nulle part).

