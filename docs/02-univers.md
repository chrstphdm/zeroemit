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
| Une station a besoin du relevé **et** du type de terrain | `join` sur l'identifiant de tuile | Deux flux se rejoignent |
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
| `oil` | Hydrocarbures | Noir | Se traite bien, mais laisse des boues |
| `metals` | Métaux lourds | Violet | Ne se dégrade pas : on l'extrait et on le stocke |
| `plastics` | Microplastiques | Bleu | Retient parfois d'autres polluants : à séparer en premier |
| `solvents` | Solvants | Jaune | Volatils : les traiter vite |
| `forever` | Polluants éternels | Rouge | Très difficiles : seule la station la plus chère en vient à bout |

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

### Terrains

`sand` (sable), `clay` (argile), `rock` (roche), `marsh` (marais), `urban` (urbain). Le terrain modifie l'efficacité de certaines stations (d'où les niveaux `join` et `combine`).

## Direction artistique

- **Une esthétique de tableau de bord de données**, pas un paysage peint : grille de tuiles nettes, couleurs franches pour les états et les polluants, tuyaux et flux animés, typographie de console. On se distingue ainsi de Terra Nil (paysage qui reverdit) et du pixel art rétro de Gitvana.
- La carte et le pipeline sont visibles côte à côte : chaque tâche qui se termine change une tuile.
- Palette accessible (daltonisme) : la couleur n'est jamais la seule information (motif ou icône par polluant).
