# 0019 — Agents de dépollution et chaînes de fabrication

- Statut : proposé
- Date : 2026-12-09

## Contexte

Dans l'univers actuel (ADR 0006, ADR 0011), le joueur envoie des tuiles à des machines, les stations, et traite leurs résidus. Il ne fabrique rien. Or les vrais pipelines Nextflow fabriquent sans cesse des produits intermédiaires : un produit construit une fois puis lu par chaque échantillon, des résultats regroupés puis combinés, plusieurs étapes dont chacune dépend de la précédente. Ce sont les concepts clés des actes 4 et 5 (channels de valeur, `collect`, `join` entre process, workflows nommés, modules), et la métaphore ne les mettait pas en scène.

L'esquisse `docs/esquisses/valorisation.md` a testé une réponse sans changer de monde : des **agents de dépollution** inspirés de techniques réelles. Ses pipelines passent `nextflow lint` et ont tourné avec Nextflow 26.10.7.

La comparaison avec le catalogue des formations officielles a aussi montré deux manques : les **meta maps**, trop peu travaillées, et les **pipelines distants**, absents.

## Décision

### Les agents

- **À côté des machines**, le joueur dispose d'agents :
  - boudins de cheveux ;
  - bactéries mangeuses d'hydrocarbures ;
  - pleurotes ;
  - bactéries fixatrices de métaux ;
  - plantes accumulatrices.

  Les identifiants et les valeurs vont au glossaire de `02-univers.md`.
- **Un agent se prépare, puis s'applique.** Préparer, c'est cultiver ou tresser : un process qui fabrique l'agent. Appliquer, c'est un process à deux entrées, le relevé et l'agent.
- **Un agent capture ou élimine.**
  - Ce qu'un agent capture devient une **matière** : soit un autre agent l'élimine (les pleurotes dégradent les boudins imbibés), soit elle va au **stock** (la biomasse chargée de métaux, qui ne se dégrade pas).
  - Le stock et le compost sont des bidons (ADR 0018).
- **Deux sortes d'agents, deux sortes de channels.**
  - Un boudin est **consommé** : un par tuile, c'est un channel de file.
  - Une culture se **partage** : préparée une fois, elle sert à toutes les tuiles, c'est un channel de valeur.

  Les niveaux s'appuient sur ces deux images pour enseigner la différence, y compris son piège le plus courant : une culture issue d'une seule ligne de CSV ne traite qu'une tuile (vérifié).
- **Les agents arrivent par le catalogue de l'atelier** (`agents.csv`, document de mission, lu avec `splitCsv`).
- **Machines et agents coexistent jusqu'au bout**, dosés acte par acte :
  - acte 4 : les machines, puis le premier agent ;
  - acte 5 : les agents prennent de l'importance ;
  - actes 8 et 9 : l'arbitrage entre machines et agents devient une affaire de coût à grande échelle.

  Les polluants éternels restent l'affaire des machines (incinérateur, filtre à charbon) : aucun agent n'en vient à bout.
- **Esthétique** : un agent est une donnée (une fiche, une icône, une ligne du catalogue), jamais un être dessiné sur la carte. Pas de végétation qui pousse sur les tuiles (Terra Nil, ADR 0005).

### Le curriculum

- **Les meta maps deviennent un fil continu.** La fiche de la tuile (`[meta, relevé]`) naît à l'acte 3 de la feuille de mission. Ensuite, chaque niveau la fait circuler : `branch` sur la meta, enrichissement par le cadastre, `groupTuple` par zone, `tuple val(meta), path(reading)` dans les process, assertions de nf-test.
- **Les workflows nommés et les modules arrivent à l'acte 5**, avec une raison venue de l'histoire : le collègue de l'autre région demande la recette.
- **Le catalogue de modules** est une intention pour le jalon des actes 4 et 5 : l'écran de campagne garde les modules écrits par le joueur, et les niveaux suivants lui proposent de les inclure, avec une version de référence de secours.
- **Un niveau sur les pipelines distants** à l'acte 6 : `nextflow run` sur un dépôt, avec une révision.
- **nf-core n'est pas au programme** pour l'instant.

Le détail est dans `06-curriculum.md`.

## Conséquences

- **Le contrat des stations s'étend** à deux entrées (le relevé et l'agent préparé), et les préparations sont de nouvelles commandes. Ce sera un ADR à part, au moment de l'implémenter dans `packages/stations`, avec ses cas de conformité.
- **Le format de progression** (ADR 0017) gagnera, pour le catalogue, un champ optionnel avec le code des modules. C'est un ajout compatible.
- **Les actes 6 et 7 ne changent pas** : ils utilisent le séparateur, le digesteur et le filtre.
- **Le simulateur** avait déjà besoin, pour les actes 4 et 5, de `collect`, `first`, `flatten`, des process, des channels de valeur et des workflows nommés. Seules les stations à deux entrées sont nouvelles.
- **Pipelines distants** : il faut un dépôt public qui serve de pipeline de la vallée voisine, et vérifier que `nextflow run` et `-r` y fonctionnent depuis Codespaces.
- **Les noms des agents** évoquent des techniques réelles, simplifiées. Le jeu ne prétend pas enseigner la dépollution, et un court texte le dit.

## Options écartées

- **Changer de métaphore** (atelier, cuisine, ressourcerie) : il aurait fallu réécrire l'univers, les actes 6 et 7, et peut-être le nom ; les mondes de fabrication sont déjà très occupés (risque d'imitation) ; et on aurait perdu la carte en tuiles, qui colle à Nextflow (un fichier par échantillon, le passage à l'échelle).
- **Des agents inventés** (catalyseur forgé à partir de métaux) : moins parlants que des techniques réelles, et sans l'intuition « un boudin s'use, une culture se partage ».
- **Les agents remplacent les machines** : l'arc narratif est fort, mais on perd le dilemme machine contre agent, qui nourrit l'optimisation, et les polluants éternels ont besoin des machines.
- **Un acte nf-core** : utile, mais pas maintenant. Il reste possible en pack ou en acte bonus.
