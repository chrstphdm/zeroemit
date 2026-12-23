# 06 — Curriculum : actes et niveaux

La [v1](adr/0035-campagne-navigateur.md) propose 37 missions sur les actes 1 à 5 et 8. Les 14 exercices externes des actes 6, 7 et 10 restent dans le dépôt. Le projet à terme prévoit dix actes. Chaque niveau part d'un **problème visible sur la carte** ; le concept Nextflow en est la solution (voir `02-univers.md`). Les titres sont provisoires ; les nombres de niveaux sont des cibles.

Le fil rouge (les polluants éternels qui reviennent, `02-univers.md`) donne à chaque acte un indice, révélé par son dernier niveau.

Trois types de niveaux :

- **A — apprendre** : un problème nouveau, un concept nouveau, un objectif simple ;
- **R — répare** : un pipeline ou une exécution cassés à diagnostiquer (inspiration SadServers) ;
- **O — optimise** : réussir, puis comparer la dépollution, la durée simulée, le coût et les résidus de sa tournée à ceux de trois stratégies de référence.

## Des valeurs aux ordres de mission

| Moment | Question posée au joueur | Ce que le code permet d’établir |
| --- | --- | --- |
| 1.1–1.6 | Que dit la fiche du dépôt ? | Manipuler des valeurs recopiées et distinguer clé absente et zéro. |
| 2.1–2.5 | Tous les fichiers sont-ils arrivés ? | Émettre les chemins puis les apparier par nom. Deux chemins appariés ne prouvent aucune baisse de pollution. |
| 3.1–3.7 | Qui envoyer sur quel site ? | Ouvrir les relevés, lire la feuille CSV avec son en-tête et joindre les données par identifiant. |
| 4.1–4.8 | Qu’est-ce que la station a réellement produit ? | Suivre une tâche par relevé, distinguer sol et résidu et inspecter les fichiers de travail. |
| 5.1–5.6 | L’étape suivante reçoit-elle la bonne pièce ? | Relier des sorties aux entrées, regrouper les lots et identifier une erreur de branchement entre drone, laboratoire et station. |
| 6–7 | Peut-on rejouer et tester la tournée ? | Distinguer le cache Git et les ressources du projet, inspecter les dossiers des tâches, reproduire l’environnement et tester une sortie défectueuse. |
| 8 | Où le rejet entre-t-il dans la rivière ? | Associer les relevés aux bons sites et les analyses aux bons flacons, puis comparer les deux côtés du pont. |
| 10.1 et 10.3 | Que prouvent les relevés et le reçu des filtres ? | Rapprocher les sites par identifiant malgré l’ordre du CSV du drone et vérifier la collecte. |

Le [contrat des fichiers de terrain](adr/0033-fichiers-de-terrain.md) décrit les trois commandes simulées. L’acte 9 et le profil cloud de 10.2 sont reportés.

## Acte 1 — Lire la carte (la parcelle · Groovy utile · navigateur · ~6 niveaux)

Indice : des traces de polluants éternels sous le seuil, dans plusieurs zones (1.5).

1. **A** Un relevé de tuile : `def`, chaînes interpolées (`"Tuile ${id}"`).
2. **A** Les polluants d'une tuile sont une map : y accéder, tester une clé.
3. **A** Décider si une tuile est polluée : if/else, comparaisons, `?:`, `?.`.
4. **A** Closures : calculer la pollution totale d'une tuile avec `collect` et `sum`.
5. **A** Classer plusieurs relevés : `findAll`, `groupBy` par zone ; pourquoi il n'y a ni `for` ni `while`.
6. **R** Le carnet de l'équipe précédente ne passe pas en syntaxe stricte (`switch`, `x++`, `it`) : le corriger.

## Acte 2 — Les tuiles en mouvement (la parcelle · channels · navigateur · ~5 niveaux)

Indice : avant/après le premier nettoyage, tout baisse sauf les polluants éternels (2.4).

1. **A** Une tuile, puis cinquante : `channel.of`, puis `channel.fromPath('map/tiles/*.json')`, `view`.
2. **A** La liste de mission est déjà dans le code : `channel.fromList` contre `channel.of` (un jeton par tuile, ou un seul jeton qui porte toute la liste). `channel.value` attend l'acte 4 (niveau 6), où il change quelque chose : sans process, rien ne le distingue de `channel.of`.
3. **A** Lire un relevé dans le flux : `map` avec une closure qui extrait l'identifiant et la zone.
4. **A** Les relevés arrivent par paires (avant et après traitement) : `channel.fromFilePairs`.
5. **A** L'ordre d'arrivée change d'un lancement à l'autre : les relevés de deux zones réunis par `mix` arrivent mêlés, autrement à chaque graine. Le constater en changeant la graine, puis écrire des lignes qui se lisent sans dépendre de leur ordre (chacune dit sa tuile et sa zone).

## Acte 3 — Trier et assembler (la parcelle · opérateurs · navigateur · ~7 niveaux)

Indice : le bilan les trouve dans toutes les zones ; la coordinatrice ouvre la vallée (3.7).

Les meta maps commencent ici et ne quittent plus le joueur (ADR 0019) : chaque tuile circule avec sa fiche, `[meta, relevé]`. Pour lire les polluants d'un relevé, le code de départ fournit une fonction déjà écrite, `def readTile(f) { new groovy.json.JsonSlurper().parseText(f.text) }` : l'idiome réel, sans demander au joueur de l'écrire (décidé avec l'utilisateur, jalon 2, étape 6).

1. **A** Ignorer les tuiles propres : `filter`.
2. **A** La feuille de mission : `splitCsv(header: true)`, et la fiche de chaque tuile devient une meta map, `[meta, relevé]`.
3. **A** Un polluant par tuyau : `branch` sur le relevé, sans perdre la meta.
4. **A** Les relevés de cette parcelle ne notent pas le terrain : `join` avec le cadastre sur l'identifiant de tuile, puis enrichir la meta (`meta + [terrain: …]`).
5. **A** Préparer une barrière par zone : `groupTuple` sur `meta.zone`.
6. **A** Le catalogue de l'atelier : quel agent essayer sur quelle tuile ? `splitCsv` sur `agents.csv`, `filter` sur la cible, `combine` avec les tuiles.
7. **A** Le bilan de la parcelle : `collect` contre `toList` (`collect` déplie les tuples d'un niveau, `toList` les garde). `flatten` attend un niveau qui en a besoin.

## Acte 4 — Les stations (la vallée · process · navigateur · ~8 niveaux)

Indice : aucune station ni aucun agent ne les efface (4.8). Le premier niveau annonce la vallée et le premier vrai nettoyage.

1. **A** Première station : un process qui prend une tuile et publie son relevé traité ; la tuile change de couleur.
2. **A** La fiche voyage avec le relevé : `tuple val(meta), path(reading)`.
3. **A** Plusieurs tuiles se nettoient en même temps : parallélisme implicite ; `maxForks` quand la station est limitée.
4. **A** La station laisse des résidus : sorties nommées (`emit: treated`, `emit: residue`), et le stock des boues dans un bidon.
5. **A** Les boudins de cheveux : un process qui en tresse plusieurs (`flatten`), un boudin consommé par tuile ; en tresser assez (channel de file).
6. **R** Une seule tuile traitée : la culture de bactéries, issue d'une ligne du catalogue, est consommée par la première tâche ; `first()` en fait un channel de valeur, partagé par toutes. C'est ici qu'arrive `channel.value` (le seuil, le même pour toutes les tâches).
7. **R** Une station échoue sur certaines tuiles : lire `.command.sh` et `.command.err` dans `work/`.
8. **O** Choisir la bonne station ou le bon agent par polluant, pour maximiser la dépollution au moindre coût.

## Acte 5 — La chaîne de traitement (la vallée · pipelines · navigateur · 6 niveaux)

En 5.5, Rachel rappelle depuis la passerelle. En 5.6, les reçus du tamis écartent une confusion entre les mesures de plastique et les photos de la mousse.

1. **A** Enchaîner tamis, séparateur et digesteur. Distinguer le relevé du sol du bordereau des boues.
2. **R** Regrouper les trois bordereaux avec `collect` et les renommer avec `stageAs` pour une seule livraison de 138 unités, soit 69 unités de compost.
3. **A** Réutiliser la tournée avec les paramètres de seuil et de budget en `params`.
4. **A** Garder l’identifiant du site dans le workflow nommé `prepare` avant d’appeler le module fourni `SIEVE`.
5. **O** Garder chaque polluant à 40 unités au plus par site sans résidu abandonné, avec un budget de 14 crédits.
6. **R** La tournée du moulin. Une station reçoit les mesures brutes. Acheminer les ordres du laboratoire et lire les trois reçus avec `splitCsv`.

## Acte 6 — Sur le terrain (la région · le vrai Nextflow · local · 7 niveaux)

Indice : en 6.4, les relevés traités montrent la mousse que le séparateur laisse et que le filtre réduit à peine ; en 6.5, le collègue la voit plus épaisse vers l'amont. Le pipeline de 6.5 est le sien.

1. **A** Premier `zeroemit watch` : le même pipeline tourne avec le vrai Nextflow ; lire la vraie console.
2. **A** Explorer le vrai `work/` ; `nextflow log`.
3. **A** Une station change en fin de chaîne : `-resume` ne retraite que ce qui doit l'être.
4. **A** Configuration : `nextflow.config`, sélecteurs `withName` / `withLabel`, profils.
5. **R** `nextflow lint` signale des erreurs : les corriger.
6. **A** Retrouver la révision de Charles avec `-r`, puis le dépôt en cache avec `nextflow list`. Comparer le cache des projets, les fichiers de l’exercice et le dossier de travail des tâches.
7. **R** Cinq unités d’écart. En changeant de dossier de lancement, le drone ne trouve plus `assets/calibration.tsv`. Retrouver la table depuis `projectDir`, puis vérifier les résultats des deux sondes pour F01, F02 et F03. Une même valeur fichier est réutilisée par les tâches des deux processus.

## Acte 7 — Kits scellés et certificats (la région · conteneurs et tests · local · ~5 niveaux)

Indice : une zone certifiée s'est de nouveau salie. En 7.1, le collègue n'obtient pas les mêmes résultats avec le même pipeline.

1. **A** Sur le PC du dépôt, activer `apptainer.enabled` et associer le kit SIF au séparateur avec la directive `container` ([ADR 0034](adr/0034-apptainer.md)).
2. **R** Une chaîne de deux process, un seul dans le conteneur : l'autre échoue (code 127) ; lire `.command.err` dans `work/`, mettre le conteneur sur tous les process.
3. **A** Certifier une station : premier test nf-test de process, qui doit détecter une station en panne (ADR 0014).
4. **A** Certifier une zone : test de workflow et snapshot, qui doit lui aussi détecter la panne.
5. **R** Un certificat ne correspond plus : comprendre pourquoi, puis mettre à jour le snapshot sciemment. Le diff mêle un changement voulu (le filtre à charbon ajouté) et une régression (le digesteur rebranché sur les relevés traités) ; une assertion écrite à la main fait échouer une mise à jour à l'aveugle (`--update-snapshot`).

## Acte 8 — Le centre régional (navigateur, cinq missions)

Le joueur [remonte la rivière](adr/0036-enquete-du-pont.md) avec Rachel. Les cinq scripts se modifient dans `main.nf`.

1. **Six plages sur la carte**. Lire l’en-tête du CSV et extraire avec `map` la mesure de polluants éternels pour chaque plage.
2. **Au confluent**. Associer les résultats du laboratoire au carnet de la barque par identifiant avec `join`. Choisir le bras à remonter.
3. **Sous le saule**. Suivre la sortie de `SIEVE` pour distinguer le relevé initial du fichier traité. Le plastique baisse, les 31 unités de polluants éternels restent.
4. **Une botte dans le panier**. Filtrer les relevés du drone qui dépassent le précédent maximum de chaque site. Une égalité ne suffit pas.
5. **Les deux côtés du pont**. Réparer le produit cartésien de six flacons et six analyses. Utiliser `join` puis `groupTuple` pour comparer les deux groupes de trois. La réussite ouvre l’épilogue.

## Acte 9 — La flotte mondiale (le continent · cloud · navigateur simulé · ~6 niveaux)

Indice : la flotte remonte le gradient ; le budget oblige à choisir.

1. **A** Le centre régional est saturé : exécuteur batch cloud, `workDir` sur stockage objet.
2. **R** Le pipeline échoue faute de conteneur : comprendre pourquoi le cloud l'exige.
3. **A** Unités mobiles à prix cassé, mais rappelables : instances spot et relances.
4. **O** Tenir le budget du continent.
5. **O** Les transferts coûtent : réduire ce qui transite par le stockage objet.
6. **O** Compromis durée / coût : deux histogrammes, deux solutions différentes.

## Acte 10 — La source (le dénouement · pipeline final · local · ~3 niveaux)

Les exercices 10.1 et 10.3 restent des prototypes hors v1. Le parcours du joueur se termine avec l’épilogue de 8.5. Le cloud et la mission 10.2 sont reportés.

1. **A** Les résultats de tous les actes pointent vers l'amont : construire le pipeline complet (modules, sous-workflows, conteneurs, tests).
2. **A** Le lancer avec trois profils : local, slurm (simulé ou cluster en conteneurs), cloud (configuration validée, exécution simulée).
3. **O** À la prochaine pluie, isoler la source et certifier le bilan des cinq sites. La mission contrôle les quantités confinées, les filtres collectés et le trop-plein.

## Défi permanent — la carte de la semaine

Le [classement de la semaine](11-classement.md) est une répétition locale de 4.8 avec des équipes fictives, accessible uniquement en développement. La participation en ligne est reportée.

## Défi bonus — écrire un niveau

Écrire un niveau au format YAML, qui passe le schéma, `nextflow lint` et la conformité. Meilleure preuve de compréhension, et moteur de contributions.

## Packs externes

Un pack ajoute des actes en mode local, dans un dépôt séparé chargé par `--pack`. Exemple prévu : un pack privé qui enseigne le template de pipeline d'une équipe (arborescence, conventions de modules et de meta map, profils de l'infrastructure, style des tests, intégration continue). Aucun contenu de pack ne vit dans ce dépôt.
