# 0031 — Débrief de niveau et écrans d'acte

- Statut : accepté (par le propriétaire, 2026-12-21 : manifeste `pack.yaml` et débriefs facultatifs)
- Date : 2026-12-21

## Contexte

La revue narrative (#68, `docs/revues/narration/`) constate que les niveaux sont des missions isolées : le fil rouge des polluants éternels n'apparaît nulle part, le passage d'une échelle à l'autre ne se sent pas et la première vraie dépollution (4.1) n'est pas mise en scène. Le format de niveau v1 (ADR 0009) n'a que deux textes de récit, `story` (le problème, avant de jouer) et `goal` (l'objectif épinglé). Rien ne parle au joueur **après** la certification, ni au début ou à la fin d'un acte.

Le brief « intro + narration » validé au shape (« Débrief + écran d'acte ») prévoit trois moments : un débrief à la certification de chaque niveau, un écran d'ouverture avant le premier niveau d'un acte, et un écran de clôture après son dernier niveau. Ils sont écrits par des auteurs de niveaux, en français et en anglais, sans TypeScript (règle de `07-format-niveau.md`).

## Décision

1. **Champ de niveau `debrief`**, facultatif, `{ fr, en }` non vides. Il s'affiche une fois le niveau certifié, avec le tampon. Il dit en une à trois phrases ce qui a changé sur la carte et, quand le niveau en porte un, l'indice du fil rouge que la sortie du joueur vient de montrer (`02-univers.md` : « le récit pose la question ; la console y répond »). Il ne donne jamais la solution du niveau suivant.
2. **Écrans d'acte dans le manifeste du pack**, champ facultatif `acts` de `pack.yaml` : une liste d'entrées `{ act, opening: { fr, en }, closing: { fr, en } }`.
   - `opening` s'affiche avant le premier niveau de l'acte. Au changement d'échelle (actes 4, 6, 8, 9), la coordinatrice y dit ce qui casse.
   - `closing` s'affiche quand le dernier niveau de l'acte est certifié. Il fait le bilan et pose la question de l'acte suivant.
   - Une entrée par acte au plus ; un acte qui a des écrans doit avoir au moins un niveau dans le pack (`loadPack`). Un pack d'équipe peut avoir ses propres écrans.
   - Le titre et l'échelle de l'acte restent dans le jeu (`ACT_TITLES`, `ACT_SCALES`) pour cette étape.
3. **Compatibilité ascendante** : les deux champs sont facultatifs. Tout niveau et tout `pack.yaml` valides restent valides, sans changer de version de format. Le jeu sans texte de débrief ou d'écran garde son comportement actuel.
4. **Personnages** : la coordinatrice de mission s'appelle **Rachel** et le collègue d'une autre région **Charles**, en hommage à Rachel Carson et à Charles Darwin (prénoms proposés par Codex à la demande du propriétaire, qui voulait des noms de scientifiques). Ce sont des personnages de fiction : ni nom de famille, ni biographie, ni citation attribuée aux personnes réelles. Ils parlent par leurs messages et leurs documents ; aucun portrait, aucun personnage sur la carte. Les noms entrent dans le glossaire de `02-univers.md`.
5. **Ordre de livraison** (#68) : cet ADR et le schéma ; les textes des actes 1 et 2 ; les textes des actes 3 et 4 ; l'interface du débrief et des écrans d'acte ; la page d'intro. Les textes et l'interface peuvent avancer en parallèle une fois ce schéma fusionné.

## Conséquences

- Les auteurs écrivent tout le récit en YAML ; le schéma JSON régénéré (`schemas/level.schema.json`) connaît `debrief`.
- Les lecteurs qui parcourent `levels/` (le jeu, `loadPack`, les tests de niveaux, les empreintes de l'ordonnanceur) ne voient aucun nouveau fichier : `pack.yaml` est déjà exclu partout.
- Une CLI antérieure (par exemple la bêta 0.1) refusera un `pack.yaml` qui contient `acts`, car le manifeste est fermé. Les packs du jeu sont livrés avec leur CLI, donc seul un pack externe écrit pour une version plus récente est touché ; le message dit quel champ est en trop.
- `pack.yaml` grossit avec les textes des dix actes (une trentaine de lignes par acte au plus).
- Tant que l'interface n'existe pas, `debrief` et `acts` sont lus et validés, mais pas affichés.

## Questions ouvertes

- Rendre `debrief` obligatoire pour les actes 1 à 4 une fois leurs textes écrits (un test du pack de base suffit, sans toucher au schéma).
- Déplacer `ACT_TITLES` et `ACT_SCALES` du jeu vers `acts`, pour que le récit d'un acte tienne en un seul endroit.

## Options écartées

- **Un fichier `act.yaml` dans chaque dossier d'acte** (première idée du brief). Cinq lecteurs de ce dépôt prennent tout `*.yaml` sous `levels/` ou sous un dossier d'acte pour un niveau : le jeu (`import.meta.glob` de `levels.ts`), `loadPack` (donc la CLI et `check-local-levels`), le test `levels/`, les empreintes de l'ordonnanceur et le test des vérifications du jeu (`checks.test.ts`). Il aurait fallu les exclure un à un, et le prochain lecteur l'aurait oublié ; une CLI antérieure aurait refusé tout le pack du jeu. Le manifeste, déjà exclu partout, n'a pas ce défaut.
- **Des textes dans le code du jeu** (`i18n.ts`) : les auteurs de niveaux et les packs d'équipe n'y ont pas accès.
- **Un `debrief` dans `story`** (un seul texte, coupé par l'interface) : mélange l'avant et l'après, et l'avant serait lu avant de jouer.
