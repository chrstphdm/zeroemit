# 02 — L'univers

> Décidé : ADR 0006 (univers) et ADR 0007 (nom).

## En une phrase

La carte est polluée ; le joueur écrit des pipelines qui la dépolluent, et chaque concept Nextflow arrive pour résoudre un problème qu'il vient de rencontrer sur la carte.

## Le monde

- **La carte** est découpée en **tuiles**. Chaque tuile a un relevé : un petit fichier JSON (identifiant, zone, type de terrain, polluants et concentrations).
- **La couleur d'une tuile** dit son état : polluée, en cours de traitement, traitée avec des résidus, propre, certifiée.
- **Le pipeline du joueur** lit les tuiles, les envoie vers des **stations de traitement**, et la carte se nettoie sous ses yeux, tuile par tuile, au rythme des tâches qui se terminent.
- Aucune connaissance disciplinaire n'est requise : des polluants (des couleurs et des noms), des stations, des contraintes.

Exemple de relevé :

```json
{ "tile": "B07", "zone": "B", "terrain": "sand", "pollutants": { "oil": 42, "metals": 8 } }
```

## Chaque concept naît d'un problème sur la carte

| Le problème que le joueur rencontre | Le concept qui le résout | Ce qu'il voit |
| --- | --- | --- |
| Lire le relevé d'une tuile et décider si elle est polluée | Groovy : maps, conditions, closures | Les tuiles polluées clignotent |
| Il y a 50 tuiles, pas une | `channel.fromPath`, `view` | Les tuiles défilent dans le tuyau |
| Inutile de traiter les tuiles propres | `filter`, `map` | Les tuiles propres sont ignorées |
| Une première station de traitement | `process` | La tuile change de couleur |
| Traiter une tuile après l'autre prend une éternité | Parallélisme implicite | Plusieurs tuiles se nettoient en même temps |
| Chaque polluant demande une station différente | `branch` | Le flux se sépare en tuyaux colorés |
| Le traitement laisse un résidu qu'il faut traiter à son tour | Sorties nommées (`emit`), enchaînement | La tuile passe du rouge à l'orange, puis au vert |
| La coordinatrice envoie la liste des tuiles à traiter | `splitCsv` sur la feuille de mission | Le document se découpe en fiches |
| Une station a besoin du relevé **et** du type de terrain, noté dans le cadastre | `join` sur l'identifiant de tuile | Deux flux se rejoignent |
| Une barrière se construit pour une zone entière | `groupTuple` par zone | Les tuiles d'une zone se regroupent |
| Quelle station marche le mieux sur quel terrain ? | `combine` | Une grille d'essais |
| Le rapport final doit couvrir toute la carte | `collect` | La carte entière apparaît dans le rapport |
| On change une station en fin de chaîne : faut-il tout refaire ? | `-resume` | Les tuiles déjà propres restent vertes |
| Deux régions appliquent le « même » traitement et n'obtiennent pas la même couleur | Conteneurs | Le kit scellé donne enfin le même résultat partout |
| Prouver qu'une zone est propre avant de la rendre | nf-test | Un tampon « certifiée » sur la zone |
| La carte passe à 2 000 tuiles, la machine ne suit plus | Exécuteur SLURM, ressources | Une file d'attente au centre régional |
| Le centre régional est saturé | Cloud, instances spot, budget | Des unités mobiles arrivent ; certaines sont rappelées en cours de route |

## Le fil d'Ariane : le passage à l'échelle

Une parcelle, une vallée, une région, un continent. Chaque saut d'échelle casse la solution précédente et oblige à apprendre la suite. C'est l'argument de Nextflow rendu jouable : le même pipeline, de son poste au cloud.

| Échelle | Actes | Ce qui change |
| --- | --- | --- |
| La parcelle | 1 à 3 | Quelques tuiles, on apprend à les lire et à les trier |
| La vallée | 4 et 5 | Des stations, des chaînes de traitement, des résidus |
| La région | 6 et 7 | Le vrai terrain : reprise, configuration, kits scellés, certification |
| Le pays | 8 | Des milliers de tuiles, le centre de calcul régional |
| Le continent | 9 | La flotte mondiale d'unités mobiles, le budget |
| La source | 10 | Le dénouement |

## L'histoire

- **Fil rouge** : un même polluant revient, de site en site, même après traitement. Les indices viennent des résultats des pipelines du joueur (concentrations qui augmentent en aval, zones touchées). La source, en amont, n'est révélée qu'au dernier acte.
- **Personnages** : peu nombreux, humains, au service de l'histoire (une coordinatrice de mission qui confie les sites, un collègue d'une autre région dont les résultats ne correspondent jamais). Pas d'animal mascotte.
- **Ton** : plein d'espoir, un peu d'humour, jamais moralisateur. La pollution est un problème à résoudre, pas un sermon.

## Glossaire (à compléter, jamais à contredire)

### Polluants

Le jeu fonctionne avec des polluants abstraits identifiés par une couleur ; les noms réalistes ci-dessous donnent de la texture sans exiger de connaissance.

| Identifiant | Nom affiché | Couleur | Particularité |
| --- | --- | --- | --- |
| `oil` | Hydrocarbures | Bleu nuit, reflet irisé | Se traite bien, mais laisse des boues |
| `metals` | Métaux lourds | Gris argent | Ne se dégrade pas : on l'extrait et on le stocke |
| `plastics` | Microplastiques | Rose | Retient parfois d'autres polluants : à séparer en premier |
| `solvents` | Solvants | Violet | Volatils : les traiter vite |
| `forever` | Polluants éternels | Blanc menthe (mousse) | Très difficiles : seule la station la plus chère en vient à bout |

### Stations de traitement

Aucune station n'est la meilleure partout ; ce sont ces compromis qui rendent la compétition intéressante.

| Identifiant | Nom affiché | Vitesse | Coût | Efficace contre | Résidu ou contrepartie |
| --- | --- | --- | --- | --- | --- |
| `sieve` | Tamis | Rapide | Faible | `plastics` | Libère les polluants retenus par les plastiques |
| `separator` | Séparateur | Moyenne | Moyen | `oil`, `solvents` | Boues à traiter |
| `filter` | Filtre à charbon | Rapide | Moyen | `solvents`, `forever` (partiel) | Filtres saturés à traiter |
| `extractor` | Extracteur | Lente | Élevé | `metals` | Métaux à stocker |
| `digester` | Digesteur | Lente | Faible | `oil`, boues | Peu de débit |
| `incinerator` | Incinérateur | Très rapide | Très élevé | Presque tout | Émissions dans l'air : grosse pénalité sur l'axe « résidus » |

### Résidus

Ce que laissent les stations (ADR 0011). Un relevé de résidus a la forme d'un relevé de tuile ; une station peut le traiter à son tour.

| Identifiant | Nom affiché | Laissé par |
| --- | --- | --- |
| `sludge` | Boues | Séparateur |
| `spent_filters` | Filtres saturés | Filtre à charbon |
| `stored_metals` | Métaux à stocker | Extracteur |
| `emissions` | Émissions dans l'air | Incinérateur |

### Valeurs des stations

La formule et la commande sont fixées par l'ADR 0011. Les valeurs ci-dessous sont de l'équilibrage : on peut les changer sans ADR, en modifiant ici et dans `packages/stations/src/table.ts` (la source pour le code), puis en réenregistrant les sorties de conformité.

| Station | Efficacité (% retiré) | Terrain (% de l'efficacité ; 100 sinon) | Résidus | Durée (s simulées) | Coût |
| --- | --- | --- | --- | --- | --- |
| `sieve` | plastics 90 | clay 80 | aucun | 10 | 1 |
| `separator` | oil 80, solvents 60 | clay 70, marsh 80 | `sludge` = 100 % de oil + solvents retirés | 30 | 3 |
| `filter` | solvents 85, forever 40 | urban 90 | `spent_filters` = 100 % du retiré | 15 | 3 |
| `extractor` | metals 90 | rock 70, clay 85 | `stored_metals` = 100 % du retiré | 60 | 8 |
| `digester` | oil 60, sludge 80 | marsh 120, urban 80 | aucun | 90 | 1 |
| `incinerator` | 95 sur tout, sauf metals et stored_metals (0) | — | `emissions` = 50 % du retiré | 5 | 15 |

### Terrains

`sand` (sable), `clay` (argile), `rock` (roche), `marsh` (marais), `urban` (urbain). Le terrain modifie l'efficacité de certaines stations (d'où les niveaux `join` et `combine`).

### Bidons

Les sorties du pipeline, à droite de l'écran de niveau (ADR 0015). Un bidon est une sortie de workflow du joueur (ADR 0018) ; il porte son nom et une règle d'acceptation (« hydrocarbures + solvants seulement », « sans hydrocarbures », « boues seulement »). Conforme, il est rendu ; un jeton refusé le fait échouer.

### Agents de dépollution

Décidé (ADR 0019). À côté des stations, des agents inspirés de techniques réelles, simplifiées. Un agent se **prépare** (process qui le fabrique) puis s'**applique** (process à deux entrées : le relevé et l'agent). Il **capture** (la matière captée est éliminée par un autre agent ou stockée) ou il **élimine**. Valeurs d'équilibrage à fixer avec l'implémentation.

| Identifiant | Nom affiché | Cible | Préparation | Effet | Laisse |
| --- | --- | --- | --- | --- | --- |
| `hair_boom` | Boudins de cheveux | Hydrocarbures | Tresser (rapide) | Capture ; un boudin par tuile, consommé | Boudins imbibés |
| `oil_bacteria` | Bactéries mangeuses d'hydrocarbures | Hydrocarbures | Cultiver (lent) | Élimine, lentement, mieux en marais | Rien |
| `oyster_mushroom` | Pleurotes | Boudins imbibés | Cultiver (lent) | Élimine ce que les boudins ont capturé | Compost |
| `metal_bacteria` | Bactéries fixatrices | Métaux lourds | Cultiver | Capture ; une culture sert toute une zone | Biomasse chargée, à stocker |
| `hyperaccumulator` | Plantes accumulatrices | Métaux lourds | Semer (très lent) | Capture, pas cher, très lent | Récolte chargée, à stocker |

Aucun agent ne vient à bout des polluants éternels : c'est l'affaire de l'incinérateur et du filtre à charbon. Un agent est une donnée (fiche, icône), jamais un être dessiné sur la carte.

### Documents de mission

Des CSV, distincts des relevés JSON des tuiles ; `splitCsv` en fait une **fiche** par ligne.

| Fichier | Nom affiché | Contenu | Tenu par |
| --- | --- | --- | --- |
| `mission.csv` | Feuille de mission | Les tuiles confiées au joueur : identifiant, zone, priorité | La coordinatrice de mission |
| `cadastre.csv` | Cadastre | Le terrain de chaque tuile, quand les relevés ne le notent pas | Le service de cartographie |
| `agents.csv` | Catalogue de l'atelier | Les agents disponibles : identifiant, cible, durée de préparation | L'atelier de la vallée |

## Direction artistique

- **Une parcelle en blocs isométriques illustrés en haute définition** (ADR 0021, ADR 0025, dans le style du pack Disgusting) : tuiles en bloc avec leur tranche de terre, chaque terrain dessiné (sable, argile craquelée, dalles de roche, eau et roseaux du marais, dalles urbaines), un décor discret qui ne porte aucune donnée, et des polluants en taches reconnaissables à leur forme (flaque noire irisée, rouille, confettis, nappe violette, mousse blanche) dont la taille suit la charge. Dépolluer efface les taches. Autour, une interface sobre de données : jetons et fiche en 16 bits (ADR 0020), typographie de console. Rien de Terra Nil (images, paysage peint continu ou qui reverdit, machines, biomes et animaux à réintroduire), rien de Gitvana, ni personnage ni animal mascotte sur la carte.
- Dans un niveau, l'écran montre les tuiles au départ, le flux du pipeline et les tuiles à l'arrivée ; la grande carte est l'écran de campagne, entre deux niveaux (ADR 0015, `12-ecran-de-jeu.md`).
- Palette accessible (daltonisme) : la couleur n'est jamais la seule information (motif ou icône par polluant).
