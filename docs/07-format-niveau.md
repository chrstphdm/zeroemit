# 07 — Format d'un niveau

Un niveau tient dans un seul fichier YAML, lu par le simulateur, la CLI locale et l'intégration continue. Écrire un niveau ne demande aucune ligne de TypeScript.

> **Version 1, figée au jalon 0** (ADR 0009). Le schéma [`schemas/level.schema.json`](../schemas/level.schema.json) est généré à partir des définitions TypeScript de `packages/levels/src/schema.ts` (`pnpm schema:write`) ; la CI échoue s'il n'est pas à jour. Les champs marqués **réservé** sont décrits ici mais leur forme n'est pas encore spécifiée : un niveau qui les utilise est refusé, avec un message qui le dit.

## Emplacement

```
levels/
  act-01-read-the-map/
    01-tile-reading.yaml
  act-03-sort-and-assemble/
    04-join-terrain.yaml
    04-join-terrain/        # fichiers volumineux ou nombreux, si besoin
      map/...
```

## Champs

| Champ | Obligatoire | Mode | Description |
| --- | --- | --- | --- |
| `id` | oui | tous | Identifiant stable, kebab-case (`^[a-z0-9]+(-[a-z0-9]+)*$`), unique |
| `act` | oui | tous | Numéro d'acte, de 1 à 10 |
| `order` | oui | tous | Position dans l'acte, à partir de 1 |
| `kind` | oui | tous | `learn`, `fix` ou `optimize` |
| `mode` | oui | tous | `browser` ou `local` |
| `title` | oui | tous | `{ fr, en }`, textes non vides |
| `story` | oui | tous | `{ fr, en }`, le problème visible sur la carte (`02-univers.md`) |
| `goal` | oui | tous | `{ fr, en }`, l'objectif épinglé en tête de l'écran : le problème que montre le code de départ, puis ce qu'il faut obtenir, en une ou deux phrases courtes ; il nomme l'opérateur qu'une vérification `uses_operator` exige, sauf si le trouver est le but du niveau ; les lignes attendues ne s'y recopient pas, l'écran les montre |
| `debrief` | non | tous | `{ fr, en }`, textes non vides (ADR 0031) : affiché une fois le niveau certifié. Une à trois phrases : ce qui a changé sur la carte et, s'il y en a un, l'indice du fil rouge que la sortie vient de montrer ; jamais la solution du niveau suivant |
| `concepts` | oui | tous | Liste non vide de concepts enseignés (`join`, `splitCsv`, `tuple-key`…) ; sert à l'index et aux statistiques |
| `nextflow` | non | tous | Version minimale requise (`26.04.0`) si le niveau utilise une fonctionnalité récente |
| `map` | oui | tous | La carte : `threshold` (seuil de tournée positif, selon les moyens disponibles et la mesure précisée par la mission) et `tiles` (voir ci-dessous) |
| `map.generator` | réservé | tous | Générateur de carte (`generator` + `seed` + paramètres) |
| `files` | non | tous | Fichiers initiaux autres que la carte : chemin relatif → contenu (la forme « chemin vers le dossier du niveau », pour les gros fichiers, est réservée) |
| `starter` | oui | tous | Code de départ : un texte (écrit dans `main.nf`) ou une map chemin relatif → contenu |
| `config` | non | tous | Contenu de `nextflow.config` |
| `checks` | oui | tous | Vérifications, au moins une (voir ci-dessous) |
| `hints` | oui | tous | Exactement trois indices `{ fr, en }`, du plus vague au plus précis |
| `solution` | oui | tous | Solution de référence, même forme que `starter` (jamais montrée d'emblée) ; utilisée par la conformité |
| `docs` | oui | tous | Liens `https://` vers la documentation officielle, au moins un |
| `variants` | réservé | tous | Générateur de variantes cachées pour le classement (voir `11-classement.md`) |
| `leaderboard` | réservé | tous | `true` si le niveau est ouvert au classement (niveaux `optimize` en général) |
| `stations` | réservé | browser | Stations virtuelles disponibles dans les process (identifiants du glossaire, paramètres surchargeables) |
| `launch` | non | browser | Ce que donnerait la ligne de commande, fixé par le niveau et jamais par le joueur (ADR 0028) : `profile` (liste de noms de profils, comme `-profile a,b`, déclarés dans `config` ou dans le fichier `nextflow.config` de chaque variante) et `params` (nom → texte, nombre ou booléen, comme `--seuil 5`). Au moins une des deux clés. Refusé dans un niveau local : il passe ses options à nf-test |
| `infrastructure` | non | browser | Le poste simulé (`model: local`) et la file simulée (`model: slurm`) partagent les mêmes paramètres de capacité totale (ADR 0028, ADR 0029). Le niveau indique `cpus` (entier de 1 à 1024) et `memory` (entier positif en KB, MB, GB ou TB, par exemple `'8 GB'` ou `'8GB'`). Le chargeur YAML vérifie que la capacité reste strictement inférieure à 2⁵³ octets, soit 8192 TB. Il accepte donc `'8191 TB'` et `'8388607 GB'`. Sans ce champ, les tâches n'ont aucune limite de ressources (actes 1 à 4). Le modèle `cloud` reste réservé. Ce champ remplace l'ancien champ réservé `executor`, qui se confondait avec `executor { }` dans la configuration. |
| `scores` | réservé | tous | Axes notés (`depollution`, `wallTime`, `cost`, `residue`) et solutions de référence pour l'histogramme |
| `tests` | oui en local, interdit en navigateur | local | Fichiers nf-test de l'exercice : chemin relatif → contenu (tests, `nf-test.config`, `tests/nextflow.config`). Écrits avec le code de départ ; le joueur les lit. Mêmes règles de chemin que `files`, sans recouvrement avec les autres fichiers du niveau |
| `environment` | non | local | `station: bin` par défaut. Avec `container`, le kit SIF local fournit la commande `station` ([ADR 0034](adr/0034-apptainer.md)). |

Tout autre champ est refusé. Le YAML est lu strictement : une clé en double est une erreur.

## Carte et tuiles

Chaque élément de `map.tiles` est un relevé :

| Champ | Contrainte |
| --- | --- |
| `tile` | Une lettre de zone et deux chiffres (`A01`, `B07`) ; unique dans la carte |
| `zone` | Une lettre, égale à la première lettre de `tile` |
| `terrain` | Un terrain du glossaire : `sand`, `clay`, `rock`, `marsh`, `urban` |
| `pollutants` | Au moins un polluant du glossaire (`oil`, `metals`, `plastics`, `solvents`, `forever`) → concentration entière ≥ 0 (les stations calculent en entiers, ADR 0011) |

## Fichiers du dossier de lancement

Le simulateur (système de fichiers virtuel), la CLI et la conformité placent les mêmes fichiers dans le dossier de lancement (`levelFiles` dans `packages/levels`) :

- `map/tiles/<tile>.json` pour chaque tuile : JSON indenté de deux espaces, clés dans l'ordre `tile`, `zone`, `terrain`, `pollutants`, retour à la ligne final. Les octets exacts font partie du format (les stations et le joueur lisent ces fichiers) ;
- chaque entrée de `files` ;
- `nextflow.config` si `config` est présent ;
- `main.nf` (ou les fichiers de la map) pour `starter` ou `solution`.

Les chemins de `files`, `starter` et `solution` sont relatifs, en `/`, sans `.` ni `..`. Ils ne doivent pas recouvrir un fichier généré (`map/tiles/…`, `main.nf`, `nextflow.config`).

## Évolution du format

- **Spécifier un champ réservé** (ajout compatible) : une PR qui met à jour ce document, `schema.ts`, le schéma généré, et contient le premier niveau qui en a besoin.
- **Tout changement incompatible** (renommer, retirer, changer le sens d'un champ, durcir une contrainte) : un ADR.

## Vérifications (`checks`)

Les contrôles de sortie portent sur ce que produit aussi le vrai Nextflow. Dans la campagne navigateur, un critère pédagogique peut en plus examiner les données du flux et rejouer le programme sur un autre exemple. Les chemins sont normalisés par rapport au dossier de lancement (le vrai Nextflow affiche des chemins absolus) : le préfixe `<dossier de lancement>/` est retiré, en prenant le chemin réel du dossier, liens symboliques résolus (sur macOS, Nextflow affiche `/private/tmp/…` même lancé depuis `/tmp/…`). Quand l'ordre d'émission n'est pas garanti (par exemple après `join`), la vérification `view` doit porter `unordered: true`.

Chaque vérification est un objet à une seule clé, son type.

| Type | Exemple | Vérifie |
| --- | --- | --- |
| `view` | `{ unordered: true, lines: [...] }` | Les lignes affichées par `view` (`lines` non vide ; `unordered` vaut `false` par défaut) |
| `launch_view` | `{ launch: { params: { budget: 3 } }, lines: [...] }` | Navigateur uniquement. Vérifie `view` lors d’un lancement indépendant. Mêmes règles pour `lines` et `unordered` que pour `view` |
| `stdout` | `{ lines: [...] }` ou `{ unordered: true, lines: [...] }` | Toutes les lignes de la sortie standard (`println` et `view`), pour les niveaux sans channel (acte 1) |
| `published` (réservé) | `{ path: results/B07.json, json: { "pollutants.oil": { lt: 5 } } }` | Un fichier publié et son contenu |
| `map` (réservé) | `{ clean_ratio: { gte: 0.9 } }` ou `{ tiles: [B07], state: clean }` | L'état final de la carte |
| `score` (réservé) | `{ residue: { eq: 0 } }` | Un score à atteindre |
| `tasks` (réservé) | `{ process: TRIM, count: 2, status: COMPLETED }` | Les tâches exécutées |
| `practice` | `{ id: the-mission-sheet, fr: "...", en: "..." }` | Navigateur uniquement. Indique le critère pédagogique lié à cette mission, en complément de `view` ou `stdout`. |
| `uses_operator` | `join` | Le code utilise un opérateur donné (analyse syntaxique ; un identifiant) |
| `not_uses` | `for` | Le code n'utilise pas une construction |
| `exit` | `success` ou `error` | Le statut final |
| `catches_fault` | `separator` | Niveaux locaux à `station: bin` seulement (ADR 0014) : les tests nf-test, qui passent, échouent quand cette station est en panne (`ZEROEMIT_FAULTY_STATION`, la station ne retire plus rien). Pour les niveaux où le joueur écrit ses tests |
| `drum` (réservé, ADR 0018) | `{ output: oil, only: [oil, solvents], max: { oil: 10 } }` | Un bidon : l'index de la sortie de workflow `results/<output>.json` ; tuiles attendues (`tiles`), combinaison autorisée (`only`), exclusions (`without`), seuils (`max`) |
| `budget` (réservé) | `{ cost_max: 1.50 }` | Actes cloud : le coût simulé reste sous le budget |

### Vérifier plusieurs lancements dans le navigateur

Un seul contrôle `practice` est permis par niveau. Son `id` doit correspondre à celui du niveau et ses deux libellés décrivent la condition vérifiée. Le jeu associe cet identifiant à une vérification écrite et testée dans `packages/game/src/lib/lesson-practice.ts`. Un identifiant sans règle ne peut pas obtenir de certification. Le YAML ne fournit aucun code à exécuter. Cette extension compatible du format v1 concerne les missions incluses dans le navigateur (ADR 0009 et 0022).

La présence d’un appel dans le code (`uses_operator`) ne suffit pas à démontrer que ses résultats sont utilisés. La [revue des 37 missions](revues/campagne/certification.md) décrit les preuves complémentaires. Le worker fait les essais sur des copies en mémoire. Seul le lancement demandé par le joueur alimente les lignes affichées, le flux et le bilan. Les comparaisons de conformité natives gardent leurs sorties de référence. Les tests de campagne vérifient séparément le critère pédagogique.

Chaque contrôle `launch_view` relance le code du joueur dans le worker après un lancement principal réussi. Il reprend les fichiers initiaux, l’infrastructure et la graine. Son champ `launch` remplace toutes les options du lancement principal. Sans ce champ, les valeurs par défaut du script et de la configuration s’appliquent. Un profil exige une configuration dans le niveau.

Le champ facultatif `launch_view.extra_tile` ajoute une fiche au seul lancement de contrôle. Elle suit le format d’une tuile de la carte, avec un identifiant inédit et une zone correspondante. Le simulateur et le rejeu natif génèrent le même JSON. La mission 2.1 exige ainsi que la liste inclue un nouveau fichier C07 sans toucher au programme. Le joueur voit les huit fiches originales dans le Flux et le verdict du second essai dans les vérifications.

Pour vérifier deux paramètres, prévoir un lancement sans options puis faire varier chaque paramètre séparément en conservant la valeur de l’autre. Chaque lancement doit réussir et produire les lignes attendues. Seul son verdict apparaît dans les contrôles. La console, les fichiers et la trace restent ceux du lancement principal. Tous les lancements partagent le délai du worker. Ces contrôles ne définissent aucune variante de classement.

L’enregistreur natif exécute la solution dans un dossier neuf pour chaque contrôle et compare directement sa sortie aux lignes du YAML. Seul le lancement principal est enregistré dans `runs.json`. Éviter les `println` dans la solution de référence car Nextflow les mêle à `view` sur la sortie standard.

## Niveaux locaux

- Le dossier d'exercice contient les fichiers du niveau (`levelFiles`), la commande `station` dans `bin/` (Nextflow ajoute ce dossier au `PATH` des tâches) et un `README.md` (histoire, objectif).
- **Tests écrits par le joueur** (acte 7) : le fichier de test est dans `starter` et `solution` (code en plusieurs fichiers), pas dans `tests`, qui garde `nf-test.config` et `tests/nextflow.config`. La vérification `catches_fault` s'assure qu'il détecte une panne. De même, un snapshot que le joueur doit mettre à jour (`tests/<test>.nf.test.snap`) est dans `starter` (l'ancien) et `solution` (le nouveau) : `zeroemit reset` remet l'ancien.
- **Stations en conteneur**. Pour `environment.station: container`, la CLI omet `bin/station` et construit l’image SIF si nécessaire. Les tâches lancées hors du kit échouent lorsque la commande manque sur l’hôte.
- **Ressources du projet**. Déclarer les petites tables de référence sous `files`, par exemple `assets/calibration.tsv` en 6.7. Le nom `assets/` est une convention de rangement. Résoudre le chemin depuis [`projectDir`](https://docs.seqera.io/nextflow/reference/stdlib-namespaces/global), puis transmettre le fichier comme [valeur réutilisable](https://docs.seqera.io/nextflow/process#multiple-inputs) aux entrées `path`. Le test de portabilité change le répertoire de lancement, fournit une table concurrente et modifie uniquement la table du projet.
- **Chemins** : nf-test lance le pipeline depuis son propre dossier (`.nf-test/tests/<hash>/`). Un chemin relatif au dossier de lancement (`'map/tiles/*.json'`) n'y trouve rien. Le code d'un niveau local part donc de `projectDir` : `channel.fromPath("${projectDir}/map/tiles/*.json")`.
- **`checks` en local** : la CLI les évalue sur la vraie sortie. Une vérification `view` y est comparée à toutes les lignes de la sortie standard, puisque Nextflow ne sépare pas `view` de `println`.
- **Vérification** : `pnpm levels:check-local` (`conformance/check-local-levels.ts`) applique la règle 6 ci-dessous avec le vrai Nextflow et nf-test.

## Packs

Un pack est un dossier : un manifeste `pack.yaml` et des niveaux YAML, rangés librement dessous (ADR 0012). Les niveaux du jeu forment le pack `zeroemit` (`levels/pack.yaml`) ; `zeroemit --pack <dossier>` en charge d'autres.

```yaml
format: 1            # version du format de pack
id: team-template    # minuscules, chiffres et tirets ; unique parmi les packs chargés
title: { fr: Notre gabarit, en: Our template }
description: { fr: …, en: … }   # facultatif
prologue:                      # facultatif, ordre de lecture
  - id: survey
    title: { fr: "Ici Rachel", en: "Rachel here" }
    paragraphs:
      - { fr: "Un relevé est arrivé.", en: "A reading just came in." }
acts:                           # facultatif (ADR 0031) : les écrans d'acte
  - act: 1
    opening: { fr: …, en: … }   # avant le premier niveau de l'acte
    closing: { fr: …, en: … }   # quand son dernier niveau est certifié
```

Le prologue contient au moins une page. Chaque page a un identifiant unique dans le prologue, un titre et au moins un paragraphe. Tous les textes sont bilingues. Le jeu associe les illustrations aux identifiants. Les versions antérieures du lecteur de packs refuseront le champ supplémentaire.

Règles : identifiants de niveaux uniques dans le pack ; un seul niveau par couple (`act`, `order`) ; actes numérotés à l'intérieur du pack ; au plus une entrée `acts` par acte, et seulement pour un acte qui a des niveaux dans le pack. `loadPack` (`@zeroemit/levels/node`) vérifie le tout, et le test `levels/` l'applique au pack du jeu.

## Exemple

Voir [`levels/examples/04-join-terrain.yaml`](../levels/examples/04-join-terrain.yaml) : un niveau de l'acte 3 (le relevé et le type de terrain arrivent séparément, `join`), rangé en 3.8 pour ne pas prendre la place d'un niveau de la campagne. Le jeu ne le montre qu'en développement, à son adresse (`#/sort-join-terrain`).

## Validation en intégration continue

Pour chaque niveau :

1. le YAML respecte le schéma ;
2. `starter` et `solution` passent `nextflow lint` à la version épinglée : aucune erreur pour les deux, aucun avertissement pour la solution ; le code de départ peut avoir des avertissements dus au code inachevé (par exemple « Variable was declared but not used »). Exception : le code de départ d'un niveau `fix` peut avoir des erreurs de lint, quand c'est la panne à réparer (acte 6, niveau 5) ;
3. la solution réussit toutes les vérifications dans le simulateur, pour au moins 20 graines ;
4. le code de départ échoue au moins une vérification (sinon le niveau est déjà résolu) ;
5. niveaux navigateur : la solution donne les mêmes sorties dans le vrai Nextflow (conformité), lancé avec `NXF_AGENT_MODE=false` et `NXF_ANSI_LOG=false` (voir ci-dessous) ;
6. niveaux locaux : les tests nf-test passent avec la solution et échouent avec le code de départ.

**Mode agent de Nextflow.** Depuis la 26.04, Nextflow passe en « mode agent » quand la variable `AGENT` ou `CLAUDECODE` vaut vrai (cas d'une session Claude Code) : le journal est remplacé par des lignes `[PIPELINE]`, `[WORKDIR]`, `[SUCCESS]` sur la sortie standard, et en 26.10.7 les lignes de `view` n'y sont plus séparées par des retours à la ligne. Ce format est fait pour un agent, pas pour une comparaison ligne à ligne. Toute exécution dont on lit la sortie (conformité, classement, CLI) fixe donc `NXF_AGENT_MODE=false`, qui l'emporte sur la détection.

### Fichiers effectivement produits par une tâche (acte 4.1)

`task_outputs: { name, contents }` est un contrôle des niveaux navigateur. Le nom est un basename simple ; `contents` est une liste non vide des contenus textuels exacts attendus, comparés comme multiensemble des fichiers effectivement produits de ce nom. Les doublons et fichiers manquants sont comptés. Ni les chaînes imprimées ni une déclaration de process ne valent fichier produit. Un lancement en erreur ne certifie pas. La conformité native lit les fichiers réguliers dans les répertoires work des tâches, sans prendre les liens symboliques staged pour des sorties. Ce premier contrôle ne prétend pas vérifier publishDir ni les noms de répertoires natifs.

Le contrôle `task_outputs` accepte facultativement `metadata`, une liste de maps chaîne → chaîne, de même longueur que `contents`. Chaque map est associée au contenu de même indice et indique les clés et valeurs obligatoires. Des clés supplémentaires sont admises. Pour un lien entre deux tâches, la fiche intégrale doit rester identique. La comparaison ignore l'ordre des tâches, mais pas la correspondance fichier/fiche. Les niveaux à métadonnées comportent aussi un contrôle view qui observe la paire dans Nextflow natif ; la comparaison de fichiers natifs seule ne peut pas prouver les métadonnées de canal.

Les contrôles de calcul du centre décrits ci-dessous restent couverts par les [exercices archivés](adr/0036-enquete-du-pont.md).

Le contrôle `task_retry` de l’ancien 8.3 attend les événements de deux tentatives successives du même process, la première en erreur, la seconde terminée, avec des demandes mémoire précises en octets. L’infrastructure SLURM peut déclarer `minimumTaskMemory` pour ce scénario. C’est une contrainte du jeu, indépendante de la mesure de la mémoire réelle et du code de sortie choisi pour la sonde native.

Le contrôle `queue_window` exige un profil sélectionné dans une mission navigateur sur SLURM simulé. Le plafond explicite de l’exécuteur doit être positif et inférieur ou égal à `max_in_flight`. Tous les processus doivent respecter cette limite, terminer exactement `completed` tâches et libérer leurs places au plus tard à `deadline_ms` millisecondes simulées. Les fins à un instant donné précèdent les départs du même instant. La configuration par défaut doit conserver son exécution locale sans plafond ajouté.

Le champ facultatif `max_cpu_ms` fixe le budget simulé en millisecondes-cœur. La durée de chaque tentative est multipliée par son nombre de cœurs réservés. Une erreur consomme le temps réservé jusqu’à l’échec. La validation refuse un calcul incomplet, une tentative non appariée ou un total qui dépasse les entiers sûrs.

Le contrôle navigateur `task_request` compare le nombre de cœurs (`cpus`), la mémoire en octets (`memory_bytes`), la limite de temps en millisecondes (`time_ms`) et la file (`queue`) aux valeurs résolues pour chaque tâche terminée du `process` demandé. Il exige une file SLURM simulée, un lancement réussi et au moins une tâche du process. La limite de temps demandée est distincte du temps de jeu écoulé.

Le contrôle navigateur `task_concurrency: { process, max_forks, completed }` exige un ordonnanceur logique effectivement utilisé par le process nommé, la limite exacte, un historique cohérent sans dépassement, toutes les tâches terminées et un run réussi. La CI native contrôle les fichiers ainsi que le nombre de tâches et le recouvrement observé de leurs intervalles start/complete. L'interface affiche le pic simulé, jamais une durée native. Le niveau utilise une limite littérale entière positive.

Pour les deux sorties nommées, `task_outputs.emit` peut spécifier le label attendu du fichier produit. Le contrôle navigateur compare le basename, les octets, la fiche facultative et le label réel ; un mauvais label ne valide pas même si les fichiers et le stdout sont corrects. Le recorder natif vérifie les fichiers et l'observation du flux par view lorsque les métadonnées sont attendues ; il ne prétend pas déduire le label d'un fichier work.

Le contrôle `task_resources: { producer, process, count }` du premier exercice de fabrication vérifie le lot réel booms.json, le nombre de tâches d'application, les jetons distincts et leur provenance dans la trace non tronquée via flatten. Ce contrôle spécialisé ne certifie pas un inventaire mondial ni la consommation native par les octets seuls.

Le contrôle `shared_resource: { producer, process, count, threshold }` exige un fichier culture.json réellement préparé une fois, les sorties traitées du nombre de tâches attendu, la même émission first issue de la préparation et la même émission channel.value du seuil comme parents de toutes ces sorties. Trace non tronquée et mode value effectif exigés. La conformité native compare les fichiers et observe séparément l'effet de la file du starter ; elle ne prétend pas extraire les mêmes identifiants de trace du vrai Nextflow.

Le contrôle `treatment_budget: { max_cost, max_remaining }` (navigateur, optimize) utilise les relevés initiaux du niveau et les commandes/fichiers réellement produits. Il exige une seule application sur chaque relevé original, vérifie les octets des sorties et résidus, accepte un autre nom local en `.json` pour la sortie traitée si le fichier correspond à `--out` et ne remplace ni l’entrée ni `residue.json`, facture les opérations effectivement exécutées et contrôle chaque concentration restante. La stratégie avec un boudin vérifie en plus sa provenance. Les coûts sont ceux du modèle, pas des prix réels. Le contrôle accepte plusieurs stratégies et ne fixe pas le stdout ; la conformité enregistre séparément le stdout de la solution de référence.

L’option `zero_emit: true` de `treatment_budget` impose en plus un bilan final de zéro résidu à évacuer. Elle autorise plusieurs boudins issus d’une même fabrication, une culture de pleurotes et une livraison groupée (ADR 0026). Le bilan débite uniquement les quantités de boudins imbibés dont les fichiers ont réellement servi à la production du compost. Le plafond `max_remaining` s’applique séparément à chaque polluant de chaque site.

Le contrôle `task_link: { from, output, to, count }` s’applique aux niveaux navigateur. Chacun des `count` fichiers nommés `output` que produit le process `from` doit alimenter une tâche distincte du process `to`, avec les mêmes métadonnées. Une tâche peut produire plusieurs sorties. Le contrôle suit les chemins et les liens de parenté entre émissions et livraisons à partir d’une trace complète. Les contrôles `task_outputs` vérifient séparément le contenu des fichiers. Pour la solution de 5.1, l’enregistreur natif vérifie les liens symboliques entre les répertoires de travail du tamis, du séparateur et du digesteur.
