# 11 — Compétition et classement

L’[ADR 0008](adr/0008-classement-sans-serveur.md) prévoit un classement sans serveur. Le simulateur recalcule chaque score à partir du programme soumis et des données de la tournée.

**État du développement** — Le défi [4.8, Sept crédits pour trois sites](../levels/act-04-the-stations/08-choose-treatment.yaml) dispose d’un rejeu local. Le [modèle de formulaire](../scripts/leaderboard/submission.yml) est inactif. Aucune Action de classement ne lit les issues ni ne publie de résultats. Les graines d’essai sont publiques et reproductibles.

## Essayer le classement local

Prépare [le dépôt avec Node 24 et pnpm](../README.md) et lance `pnpm build`. Enregistre le contenu de l’éditeur du niveau 4.8 dans `solution.nf`. Depuis la racine du dépôt, forme une soumission fictive puis transmets-la au classeur par l’entrée standard.

```sh
node scripts/leaderboard/replay.mjs --example River-Crew < solution.nf |
  node scripts/leaderboard/replay.mjs
```

La première commande écrit sur la sortie standard un tableau JSON contenant une paire `login`, `body`. Le corps reprend le champ « Pipeline Nextflow » du formulaire et son bloc de code. Pour comparer plusieurs essais, rassemble ces objets dans un seul tableau et passe-le au script.

```sh
node scripts/leaderboard/replay.mjs < essais.json
node --test scripts/leaderboard/replay.test.mjs
```

Le pseudonyme d’essai est libre. En production, seule la valeur `issue.user.login` des métadonnées GitHub pourra identifier le joueur. Le script ne vérifie aucune identité en ligne. Il accepte jusqu’à 32 soumissions par lot de 512 Kio et 32 Kio de code par soumission. Les champs supplémentaires, y compris un score, une graine ou un autre niveau, entraînent le rejet de la soumission.

## Vérifier la tournée

La [règle du défi](../packages/game/src/lib/competition.ts) exige la réussite sur la carte publique, puis sur trois variantes des relevés. Les variantes modifient les identifiants des tuiles et les quantités présentes. Un pipeline qui filtre directement sur `A02` pour retrouver l’huile échoue dès que le relevé change de nom.

L’ordonnanceur simule une machine à 4 CPU et 8 Go de mémoire. Chaque tâche dure une seconde simulée. La limite est de quatre tâches et de quatre secondes simulées par carte. Les tâches peuvent avancer en parallèle. Le score de chaque axe est la moyenne des trois variantes, sans la carte publique.

## Lire les résultats

La sortie standard contient le classement du lot au format JSON, avec `format: 1`, `level: "choose-treatment"` et un tableau de paires `{ login, value }` pour chaque axe dans `rankings`. Le nombre de soumissions rejetées va sur la sortie d’erreur. Le classement ne contient ni code, ni données de carte, ni graines.

| Axe | Mesure | Ordre |
| --- | --- | --- |
| `depollution` | Pourcentage de la masse initiale éliminée | Plus grande valeur en tête |
| `wallTime` | Durée simulée en secondes | Plus courte en tête |
| `cost` | Coût en crédits | Moins cher en tête |
| `residue` | Quantité de résidus en unités | Plus petite quantité en tête |

Chaque pseudonyme, ramené en minuscules, apparaît au plus une fois par axe. Une joueuse peut améliorer sa durée en dépensant plus de crédits et conserver son record de coût du tour précédent. Les égalités sont départagées par ordre alphabétique du pseudonyme. Le script ne conserve aucun historique entre deux appels. Pour reconstruire un classement, rejoue l’ensemble des soumissions concernées.

## Isoler le rejeu

Le [classeur](../scripts/leaderboard/replay.mjs) lance un processus par soumission valide. Il transmet uniquement le code et les graines locales par l’entrée standard. Le [point d’entrée du jeu](../packages/game/browser/entry.ts) confie le code au simulateur et aux stations virtuelles. Le script n’appelle ni shell, ni Nextflow natif, ni Docker pour exécuter une soumission.

- Le [processus enfant](../scripts/leaderboard/isolation.mjs) démarre avec un environnement vide. Les permissions de Node limitent la lecture aux fichiers nécessaires au jeu et à ses dépendances et interdisent les écritures, sous-processus, modules natifs et threads de travail.
- L’isolation réseau repose sur `sandbox-exec` sous macOS ou sur un espace de noms réseau séparé avec `unshare` sous Linux. Si l’isolation est indisponible ou interdite par l’hôte, le rejeu échoue. Il n’existe pas de repli sans isolation.
- La limite de temps réel est de huit secondes par soumission. La mémoire de l’ancienne génération de V8 est plafonnée à 128 Mio et la réponse à 1 Kio. Un dépassement de temps ou de sortie écarte la soumission. Une erreur de démarrage de l’enfant interrompt le lot.
- Une réponse valide contient exactement quatre mesures numériques finies et positives ou nulles. Le programme doit passer les contrôles du niveau sur la carte publique et toutes les variantes. Un affichage de résultats écrits en dur ne suffit pas.

## Étapes prévues avant un classement public

Les niveaux ouverts au classement et la carte de la semaine ont besoin de variantes cachées. Les données d’origine figurent dans le dépôt. Rejouer les solutions avec d’autres relevés permet de vérifier qu’elles s’adaptent. Le protocole visé prévoit de calculer les moyennes par axe sur les variantes et de vérifier aussi la carte publique.

1. Un formulaire d’issue GitHub recueillera le programme. Une issue publique expose le code transmis. Il faudra le signaler au joueur avant l’envoi.
2. Une Action de rejeu utilisera une version de confiance du simulateur et les graines de la compétition. Elle limitera les tâches et la durée simulée, en complément des limites réelles, et n’affichera aucun détail des variantes cachées.
3. Une étape de publication séparée mettra à jour le JSON sur GitHub Pages. Le jeu pourra alors afficher un podium par axe et enrichir les histogrammes.
4. La carte de la semaine sera générée à partir d’une graine publique le lundi. Les variantes cachées seront tirées à la clôture.

Une équipe pourra utiliser un dépôt de classement dédié pour une compétition privée. La v1 ne prévoit ni comptes propres au jeu, ni serveur d’authentification, ni consultation en direct de la solution d’un autre joueur.
