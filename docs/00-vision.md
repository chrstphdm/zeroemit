# 00 — Vision

## Objectif

Faire passer un débutant de « je n'ai jamais écrit de Nextflow » à « j'écris un pipeline DSL2 testé, et je sais le lancer sur mon poste, sur un cluster SLURM et dans le cloud », en jouant.

Premier utilisateur : un bio-informaticien qui rejoint une équipe et doit être autonome sur Nextflow. Cible ensuite : la communauté bio-informatique au sens large (projet open source).

## Public

Le joueur type connaît bash et un peu de Python ou de R. Il ne connaît ni Nextflow, ni Groovy, ni les ordonnanceurs HPC, ni les services de calcul cloud.

## Compétences visées en fin de jeu

| Domaine | Le joueur sait… |
| --- | --- |
| Groovy utile | déclarer des variables (`def`), manipuler chaînes interpolées, listes, maps ; écrire des closures à paramètres explicites ; utiliser `each`, `collect`, `findAll`, `find`, `inject`, `groupBy` ; écrire une fonction ; utiliser `?.`, `?:`, `as`, `toInteger()` |
| Dataflow | distinguer channel de valeur et file d'attente ; savoir que l'ordre d'arrivée n'est pas garanti ; raisonner en parallélisme implicite |
| Opérateurs | `map`, `filter`, `flatten`, `collect`, `toList`, `splitCsv`, `branch`, `multiMap`, `groupTuple`, `join`, `combine`, `mix`, `view` |
| Process | entrées et sorties `val`, `path`, `tuple` ; meta map ; sorties nommées ; bloc `script` ; directives (`tag`, `cpus`, `memory`, `time`, `container`, `errorStrategy`, `maxRetries`) |
| Composition | workflows nommés, `take`/`main`/`emit`, modules et `include`, `params`, publication des résultats |
| Exécution | lire la console ; explorer `work/` et les fichiers `.command.*` ; comprendre le cache et `-resume` ; configurer avec `nextflow.config` et des profils ; `nextflow lint` |
| Conteneurs | directive `container`, profils docker / apptainer, pourquoi c'est la clé de la reproductibilité et de la portabilité |
| Tests | écrire des tests nf-test de process et de workflow, snapshots |
| HPC | exécuteur `slurm`, partitions et `queue`, `clusterOptions`, ressources par process, `queueSize` et `submitRateLimit`, diagnostiquer un manque de mémoire ou de temps, relancer avec des ressources croissantes (`task.attempt`), répertoire de travail partagé, `scratch` |
| Cloud | exécuteurs batch (AWS Batch, Google Batch, Azure Batch), `workDir` sur stockage objet, conteneurs obligatoires, coûts, instances spot et leurs interruptions, stratégie de relance, compromis temps / coût |
| Portabilité | lancer le même pipeline, sans toucher au code, en local, sur SLURM et dans le cloud, en changeant seulement de profil |

## Périmètre

Dans le périmètre :

- tout ce qui est listé ci-dessus ;
- des scores d'optimisation (durée, heures CPU, coût) dans les actes HPC et cloud.

Hors périmètre :

- un cours complet de Groovy (on enseigne le sous-ensemble utile en syntaxe stricte) ;
- Seqera Platform et ses services commerciaux (on peut les mentionner, pas les enseigner) ;
- l'administration d'un cluster ou d'un compte cloud (on apprend à les utiliser, pas à les installer) ;
- l'exécution réelle dans un cloud payant (le cloud est simulé ; un niveau bonus pourra utiliser un émulateur local de stockage objet).

## Relation avec la formation officielle

Le jeu complète [Hello Nextflow](https://training.nextflow.io/latest/hello_nextflow/) sans le remplacer : la formation explique, le jeu entraîne les réflexes et récompense la maîtrise. Chaque niveau renvoie vers la page de documentation officielle correspondante. On ne recopie jamais le texte de la formation (licence incompatible, voir `08-stack-licences.md`).
