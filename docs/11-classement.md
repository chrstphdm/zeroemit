# 11 — Compétition et classement

L’[ADR 0008](adr/0008-classement-sans-serveur.md) prévoit un classement sans serveur. Le simulateur recalcule chaque score à partir du programme soumis et des données de la tournée.

**État du développement** — Le défi [4.8, Sept crédits pour trois sites](../levels/act-04-the-stations/08-choose-treatment.yaml) dispose d’un rejeu local sur la carte initiale ou celle de la semaine. Le [modèle de formulaire](../scripts/leaderboard/submission.yml) est inactif. Aucune Action de classement ne lit les issues ni ne publie de résultats. L’organisateur peut répéter le défi avec des graines publiques ou enregistrer un tirage privé à la clôture.

## Essayer le classement local

Prépare [le dépôt avec Node 24 et pnpm](../README.md) et lance `pnpm build`. Enregistre le contenu de l’éditeur du niveau 4.8 dans `solution.nf`. Depuis la racine du dépôt, forme une soumission fictive puis transmets-la au classeur par l’entrée standard.

```sh
node scripts/leaderboard/replay.mjs --example River-Crew < solution.nf |
  node scripts/leaderboard/replay.mjs
```

La première commande écrit sur la sortie standard un tableau JSON contenant une paire `login`, `body`. Le corps reprend le champ « Pipeline Nextflow » du formulaire et son bloc de code. Pour comparer plusieurs essais, rassemble ces objets dans un seul tableau et passe-le au script.

```sh
node scripts/leaderboard/replay.mjs < essais.json
node --test scripts/leaderboard/*.test.mjs
```

Le pseudonyme d’essai est libre. En production, seule la valeur `issue.user.login` des métadonnées GitHub pourra identifier le joueur. Le script ne vérifie aucune identité en ligne. Il accepte jusqu’à 32 soumissions par lot de 512 Kio et 32 Kio de code par soumission. Les champs supplémentaires, y compris un score, une graine ou un autre niveau, entraînent le rejet de la soumission.

## Jouer une semaine précise

La [semaine](../scripts/leaderboard/week.mjs) commence le lundi à 00 h 00 UTC. La commande `--map` affiche uniquement les relevés publics, leur seuil, le niveau, la version de format, le lundi de référence (`week`) et la graine publique (`publicSeed`). La carte provient du générateur de variantes de 4.8. Le fichier du niveau et la progression du joueur restent intacts.

```sh
node scripts/leaderboard/replay.mjs --map
node scripts/leaderboard/replay.mjs --map --date 2026-12-23
node scripts/leaderboard/replay.mjs --weekly --date 2026-12-23 < essais.json
```

Sans `--date`, les deux modes utilisent la semaine en cours au démarrage de la commande. Pour reproduire une tournée à cheval sur deux semaines, indique la même date au format `AAAA-MM-JJ` pour la carte et le rejeu. Du lundi 21 au dimanche 27 décembre 2026, la graine publique est `20261221`. Sur cette carte, le relevé d’huile est `A46`. Le 28 décembre, la carte change.

Le mode `--weekly` vérifie la carte de la semaine puis trois variantes distinctes. Le classement porte la date du lundi dans `week`. Il ne contient aucune graine. Les graines de cet essai local sont calculables à partir de la date, ce qui permet de reproduire les tests. Sans option, le script conserve la carte initiale de 4.8, ses trois variantes de référence et le format du classement initial.

## Clore une semaine en local

À partir du lundi suivant à 00 h 00 UTC, l’organisateur peut effectuer le [tirage de clôture](../scripts/leaderboard/draw.mjs). Choisis une date de la semaine terminée, puis un fichier neuf dans un répertoire privé hors du dépôt. Cet exemple reprend la semaine du 23 au 29 décembre 2024.

```sh
mkdir -p -m 700 "$HOME/.zeroemit-draws"
tirage="$HOME/.zeroemit-draws/2024-12-23.json"
node scripts/leaderboard/replay.mjs --draw "$tirage" --date 2024-12-29
node scripts/leaderboard/replay.mjs --replay "$tirage" < essais.json
```

La commande `--draw` reste silencieuse en cas de succès. Elle vérifie la clôture à partir de l’horloge UTC de la machine, tire trois graines aléatoires de 32 bits indépendamment du calendrier et écarte les graines de la carte publique et de la répétition hebdomadaire. Elle vérifie avec le générateur du jeu que chaque site a un identifiant distinct sur l’ensemble des quatre cartes.

Le fichier local contient la version du format, le niveau, la date du lundi et les trois graines dans leur ordre de rejeu. Sa création réserve la lecture et l’écriture au propriétaire (mode `0600`) et refuse d’écraser un fichier existant. La commande `--replay` refuse les liens symboliques, les liens multiples, les fichiers appartenant à un autre compte et ceux accessibles au groupe ou aux autres utilisateurs. Elle vérifie la semaine, les graines et les identifiants avant de classer le lot.

Conserve ce même fichier pour tous les joueurs et les contestations, avec le lot complet et la révision du jeu utilisée. Reprends uniquement la commande `--replay` pour retrouver le classement à l’identique. Le chemin du fichier et les graines restent absents du formulaire et des résultats. L’organisateur garde la responsabilité du tirage unique. Un autre nom de fichier permettrait d’effectuer un second tirage.

## Vérifier la tournée

La [règle du défi](../packages/game/src/lib/competition.ts) exige la réussite sur la carte publique, puis sur trois variantes des relevés. Les variantes modifient les identifiants des tuiles et les quantités présentes. Un pipeline qui filtre directement sur `A02` pour retrouver l’huile échoue dès que le relevé change de nom.

L’ordonnanceur simule une machine à 4 CPU et 8 Go de mémoire. Chaque tâche dure une seconde simulée. La limite est de quatre tâches et de quatre secondes simulées par carte. Les tâches peuvent avancer en parallèle. Le score de chaque axe est la moyenne des trois variantes, sans la carte publique. Le [test du tirage](../scripts/leaderboard/draw.test.mjs) compare les quatre moyennes du rejeu isolé au bilan affiché par le jeu pour les stratégies au digesteur, au séparateur et au boudin. Il vérifie aussi le rejet d’une sortie écrite en dur et d’un programme qui reconnaît le site de la carte publique à son identifiant.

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

Le [classeur](../scripts/leaderboard/replay.mjs) lance un processus par soumission valide. Il transmet uniquement le code et les graines locales par l’entrée standard. Le [point d’entrée du jeu](../packages/game/browser/entry.ts) confie le code au simulateur et aux stations virtuelles. Le script n’appelle ni shell, ni Nextflow natif, ni moteur de conteneurs pour exécuter une soumission.

- Le [processus enfant](../scripts/leaderboard/isolation.mjs) démarre avec un environnement vide. Les permissions de Node limitent la lecture aux fichiers nécessaires au jeu et à ses dépendances et interdisent les écritures, sous-processus, modules natifs et threads de travail.
- L’isolation réseau repose sur `sandbox-exec` sous macOS ou sur un espace de noms réseau séparé avec `unshare` sous Linux. Si l’isolation est indisponible ou interdite par l’hôte, le rejeu échoue. Il n’existe pas de repli sans isolation.
- La limite de temps réel est de huit secondes par soumission. La mémoire de l’ancienne génération de V8 est plafonnée à 128 Mio et la réponse à 1 Kio. Un dépassement de temps ou de sortie écarte la soumission. Une erreur de démarrage de l’enfant interrompt le lot.
- Une réponse valide contient exactement quatre mesures numériques finies et positives ou nulles. Le programme doit passer les contrôles du niveau sur la carte publique et toutes les variantes. Un affichage de résultats écrits en dur ne suffit pas.

## Recette du rejeu local du 23 décembre 2026

Les tests de [rejeu](../scripts/leaderboard/replay.test.mjs) et de [clôture](../scripts/leaderboard/draw.test.mjs) contiennent les exemples acceptés et refusés. Ils utilisent le niveau livré avec le jeu. Exécuter `node --test scripts/leaderboard/*.test.mjs` après la construction.

| Essai | Résultat attendu |
| --- | --- |
| Digesteur, séparateur, boudin | Les douze moyennes correspondent à celles que calcule le jeu pour les trois variantes privées. Deux rejeux avec le même fichier donnent des résultats identiques. |
| Le programme affiche les identifiants attendus sans traiter les sites | Aucune entrée dans le classement. |
| Le filtre nomme directement le site pollué par l’huile | Réussite sur le relevé connu, échec sur les relevés renommés. |
| L’envoi ajoute un score ou impose les graines | Refus avant le rejeu. |
| 32 Kio de code UTF-8, lot de 512 Kio, réponse de 1 Kio | Chaque taille limite est acceptée. Un octet de plus est refusé. Le lot admet 32 entrées et rejette la 33ᵉ avec tout le lot. |

Avec Node 24.23.0, les 14 tests ont réussi sous macOS et Debian 13.8 ARM64, noyau 6.12.118. Un essai supplémentaire en utilisateur ordinaire sous Linux a produit la carte avec `--map --date 2026-12-23`. En relançant la même commande dans une unité temporaire systemd avec `RestrictNamespaces=yes`, le classeur a renvoyé le code 1, un diagnostic générique et une sortie standard vide. La sonde vérifie le plafond configuré de 128 Mio pour l’ancienne génération de V8. Ce contrôle ne mesure pas la mémoire totale du processus.

Pour la répétition publique du 21 au 27 décembre 2026, la solution au digesteur de `River-Crew` donne 77,3235 % de dépollution, 1 s, 5 crédits et 70,6667 unités de résidus en moyenne. Le classement du lundi sur macOS et celui du dimanche sur Linux sont identiques octet par octet. Une réponse littérale et une soumission contenant un score ont été écartées dans les deux cas.

## Répéter le parcours de soumission de 4.8 en développement

Dans le [modèle de formulaire](../scripts/leaderboard/submission.yml), le joueur est prévenu que son code et son pseudonyme deviendraient publics sur GitHub. Le modèle reste hors de `.github/ISSUE_TEMPLATE`. Aucun lien, envoi ou téléchargement de scores depuis le jeu.

Les [quatre fiches fictives](../scripts/leaderboard/fixtures/issues.mjs) reprennent la forme attendue du formulaire. Le mode `--issues` lit un tableau préparé par l’organisateur. Chaque fiche contient exactement `number`, `title` commençant par `[4.8] `, `user` contenant uniquement `login`, `body`, `created_at` et `updated_at`. Les deux dates UTC à la seconde doivent tomber dans la semaine jouée. Un numéro répété parmi les fiches valides interrompt le lot. Un fichier local ne prouve aucune identité. Pour une future collecte, la projection devra provenir d’une source de confiance, exclure les pull requests et conserver l’état soumis avant clôture.

Depuis la racine après construction des paquets, vérifier les résultats de la semaine du 14 décembre 2026 puis démarrer le jeu en mode de répétition.

```sh
mkdir -p .zeroemit
node scripts/leaderboard/fixtures/issues.mjs |
  node scripts/leaderboard/replay.mjs --issues --weekly --date 2026-12-14 > .zeroemit/weekly.json
cmp .zeroemit/weekly.json packages/game/browser/fixtures/weekly.json
pnpm --filter @zeroemit/game exec vite --mode rehearsal --host 127.0.0.1
```

Le rejet d’une soumission est attendu. Orme a simplement affiché un identifiant. Le [JSON vérifié](../packages/game/browser/fixtures/weekly.json) contient les résultats de Saule, Aulne et Peuplier. Les tests comparent ce fichier au rejeu public et vérifient séparément le chemin `--issues --replay` sur tirage privé. Les programmes, graines privées et fiches d’issues ne figurent pas dans le JSON.

Après réussite de 4.8, ouvrir **Bilan de la tournée** et changer de critère avec **Classer par**. La partie « Essai local » présente les moyennes des équipes fictives sur trois autres cartes. L’essai personnel reste dans le tableau de référence. Le podium ne change ni les certifications ni les points. Il est réservé aux adresses de boucle locale en mode `rehearsal`. La construction ordinaire et le défi 5.5 n’affichent que le bilan personnel et ses références. Pour vérifier l’aperçu avec la [recette Chrome](recette-v1.md), lancer `RC_REHEARSAL=1 node packages/game/browser/comparison.mjs`. Omettre la variable pour vérifier la version ordinaire.

## Étapes prévues avant un classement public

Les étapes ci-dessous restent à organiser en ligne. Le tirage local suppose un organisateur de confiance et une horloge correcte.

1. Un formulaire d’issue GitHub recueillera le programme. Une issue publique expose le code transmis. Il faudra le signaler au joueur avant l’envoi.
2. Une Action de rejeu utilisera une version de confiance du simulateur et les graines de la compétition. Elle conservera les limites de tâches, de durée simulée et de temps réel et n’affichera aucun détail des variantes cachées.
3. Une étape de publication séparée mettra à jour le JSON sur GitHub Pages. Le jeu pourra alors afficher un podium par axe et enrichir les histogrammes.
4. La carte de la semaine sera publiée le lundi avec sa graine publique. À la clôture, il faudra garantir un seul tirage pour toutes les soumissions et conserver ses graines dans un espace privé.

Une équipe pourra utiliser un dépôt de classement dédié pour une compétition privée. La v1 ne prévoit ni comptes propres au jeu, ni serveur d’authentification, ni consultation en direct de la solution d’un autre joueur.
