# Revue de lisibilité de FlowRenderer pour la Release Candidate (flowrenderer#26, #28)

Revue en lecture seule demandée sur #97, après la correction des `fork` (flowrenderer#28, `3a928ae`, qui contient #26). Aucune modification du dépôt FlowRenderer.

## Conditions

- Traces v2 exportées par le simulateur de main (`5c7d9ee`) avec `prototype/export-zeroemit-traces.mjs`, toutes conformes au vrai Nextflow.
- Moteur construit et installé dans l'exemple `examples/svelte-consumer`, comme en CI.
- Chrome, `deviceScaleFactor` 2, fenêtre de 1280 × 900. Cas observés : `fork`, `branch-basic`, `join-basic`, `filter-truth` et `combine`, en vue d'ensemble et en occurrences, à mi-parcours et à la fin. Aucune erreur de console (hors favicon).

## Constats

1. **Fork : corrigé** (`01`, `02`). Les deux branches partent du même port en deux courbes distinctes, chacune avec son badge ; on suit sans ambiguïté quel `map` reçoit quoi. Reste un détail : les deux badges portent le même nom, `numbers`, et un débutant peut croire à deux channels. Proposition : signaler la copie, par exemple « numbers · copie 1/2 », ou une marque de fork sur le port.
2. **Branch : deux sorties partagent un tronc** (`03`). Les arêtes `plastics` et `heavy` descendent sur le même segment vertical, et leurs badges s'y empilent : on ne voit pas d'un coup d'œil quel `view` reçoit quelle sortie. Le même routage séparé que pour le fork résoudrait le problème.
3. **Graphes de huit opérateurs : texte trop petit.** La vue cadrée descend à 50 % (`03`) : les compteurs et les jetons font environ 7 px à l'écran, ce qui est illisible sans zoom. Pour le jeu, il faut une taille de texte minimale au cadrage, ou passer automatiquement en vue d'ensemble sous un seuil.
4. **Join : « × 2 rejected » prête à confusion** (`04`). Le mot est le même que pour un `filter`, alors que `join` écarte des éléments sans partenaire. Proposition : « 2 sans paire » (unmatched), pour ne pas suggérer une condition fausse.
5. **Vocabulaire pour un débutant.** « Unsub. », « REJ », « Waiting » et « Channel 4 » sont des abréviations ou des identifiants internes, et l'interface est en anglais seulement. Pour le jeu, il faut des libellés complets fournis par l'hôte, en français et en anglais.
6. **Nœuds en vue d'ensemble** : environ les deux tiers de chaque carte sont vides. Des cartes plus basses laisseraient de la place au texte (voir le point 3).

## Captures

| Fichier | Vue |
|---|---|
| `01-fork-vue-ensemble.png` | `fork`, fin, vue d'ensemble |
| `02-fork-occurrences.png` | `fork`, étape 19 sur 37, occurrences |
| `03-branch-occurrences.png` | `branch-basic`, étape 23 sur 45, occurrences (cadrage à 50 %) |
| `04-join-vue-ensemble.png` | `join-basic`, fin, vue d'ensemble |
