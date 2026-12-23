# 0029 — Ordonnanceur simulé : temps simulé, ressources et garanties

- Statut : accepté (par le propriétaire, 2026-12-15)
- Date : 2026-12-15

## Contexte

Les actes 8 et 9 demandent au joueur de régler un pipeline pour des ressources limitées : un cluster SLURM, un cloud (le poste local — CPU, mémoire — en est le modèle de base, que les deux reprennent) (famille 10 de #137, plan en sept PR, ADR 0027 et 0028). Aujourd'hui le simulateur n'a qu'un ordonnanceur **logique** (`runtime/path-process.ts`, `runtime/dataflow.ts`) :

- une tâche est admise tant que `maxForks` le permet, sa fin est différée dans l'ordre que tire la graine (`deferTask`) ;
- il n'y a ni horloge, ni CPU, ni mémoire, ni file d'attente : `TaskSchedule` ne garde que des événements `start`, `finish` et `error` avec le nombre de tâches actives ;
- la trace v2 (ADR 0023) et la sortie des niveaux de l'acte 4 en dépendent. La bêta privée des actes 1 à 4 est figée sur le commit 40e72ea.

Les PR 1 à 3 du plan (directives, `task.*`, configuration, profil) donnent déjà à chaque tâche ses réglages résolus (`TaskSchedule.taskSettings`) sans qu'ils changent l'ordonnancement. La PR suivante les fait agir : c'est une décision de structure, car elle remplace le cœur de l'exécution des process.

## Décision

1. **Un ordonnanceur à événements discrets**, dans un module à part (`packages/sim/src/runtime/scheduler.ts`), remplace l'ordonnanceur logique. Il tient une horloge **simulée** en millisecondes entières, les ressources de l'infrastructure du niveau (champ `infrastructure`, ADR 0028 : CPU et mémoire du poste, puis partitions, instances), une file d'attente, `maxForks`, `executor.queueSize` et `submitRateLimit`. Chaque tâche demande `task.cpus`, `task.memory` et `task.time` ; elle part quand les ressources le permettent.
2. **Sans `infrastructure`, rien ne change.** Un niveau qui ne déclare pas d'infrastructure (tous les niveaux des actes 1 à 4) tourne comme aujourd'hui : ressources illimitées, seul `maxForks` borne, même ordre de fin pour une graine donnée.
3. **Garanties de non-régression**, vérifiées avant toute fusion :
   - le format de la trace v2 ne change pas : aucun événement, aucun champ ajouté ; une extension de la trace est une autre décision, avec son propre ADR (comme le dit l'ADR 0023) ;
   - pour **chaque niveau de l'acte 4 et chaque graine** testée (les 20 graines du test de conformité au minimum), la sortie standard, les fichiers produits, `taskSchedules` (événements et `active`) et la trace sont **identiques** avant et après la PR ;
   - la preuve est un test qui compare à des empreintes enregistrées depuis `main` avant le changement, et la CI `native-process` reste verte ; ces empreintes ne sont jamais régénérées dans la PR qui change l'ordonnanceur.
4. **Frontière entre le temps simulé et la mesure réelle.**
   - Une durée de tâche simulée vient du niveau ou du modèle de la station (déclarée, déterministe, tirée de la graine si elle varie). Ce n'est jamais une mesure : elle ne dépend pas de l'horloge de la machine du joueur.
   - Tout ce qui s'affiche porte la mention « simulé » (temps, charge, coût). Le mode local mesure le vrai Nextflow (trace natif) ; les deux ne se mélangent jamais dans un même écran ou un même score.
   - Le temps simulé et l'usage des ressources sortent par `RunResult.taskSchedules` (pour les vérifications et l'écran), pas par la trace v2.
5. **Ce qui n'est pas modélisé**, dit comme tel dans `docs/04-simulateur.md` : le coût de soumission et de préparation d'une tâche, les temps d'entrée-sortie et de transfert (sauf ceux que l'acte 9 déclare), la contention mémoire au-delà de ce qui est réservé, le cache et `-resume`, les hachages des répertoires de travail, la politique exacte de la file de Nextflow tant qu'elle n'est pas sondée, et les codes de sortie d'une tâche tuée (137, 140) tant qu'ils ne sont pas sondés (PR 5). Aucun événement intermédiaire n'est inventé : si une étape n'est pas observée sur le vrai système, elle n'apparaît pas.
6. **Ce qui est vérifié contre le vrai Nextflow, et ce qui ne l'est pas.** Les règles observables (une tâche qui demande plus de CPU que le poste n'en a échoue, ce que fournissent `task.*`, la priorité des réglages) passent par des cas de conformité. L'ordre et l'instant des fins de tâches sont **simulés** : le simulateur ne prétend pas reproduire ceux de Nextflow, et la documentation ne présente pas cette approximation comme le comportement exact.
7. **Une divergence se soumet au propriétaire.** Toute différence de sortie ou de trace sur l'acte 4, et toute différence avec le vrai Nextflow que la PR ne sait pas supprimer, est : (a) décrite dans la PR et dans `docs/STATUS.md` avec l'avant et l'après ; (b) signalée sur #137 ; (c) jamais absorbée en modifiant une empreinte ou un fixture. La PR attend l'accord explicite du propriétaire ; s'il accepte, un ADR ou un amendement de celui-ci le consigne ; s'il refuse, on corrige le code.
8. **Développement isolé.** L'ordonnanceur se développe et se qualifie sur une branche dédiée, hors de la bêta figée. Il n'arrive sur `main` qu'avec l'accord du propriétaire, après relecture croisée (member_A puis le leader), et ne bloque aucune autre PR de la famille 10. `pnpm architecture:check` passe (ADR 0022).

## Conséquences

- Les actes 8 et 9 peuvent enseigner la limite de ressources : demander trop échoue, demander juste attend dans la file, et le joueur voit un temps **simulé**.
- Le coût : un module de plus à tenir, et un test d'empreintes de l'acte 4 à garder à jour par décision, jamais par réflexe.
- Le simulateur reste honnête : ses durées sont des durées de jeu, pas des promesses de performance.
- Les PR 5 à 7 (reprises, SLURM, cloud) se greffent sur cet ordonnanceur sans changer la trace ; si l'une d'elles en a besoin, elle passe par un ADR.

## Options écartées

- **Étendre l'ordonnanceur logique sur place** : mêle l'ancien et le nouveau comportement dans `path-process.ts` et rend la non-régression de l'acte 4 invérifiable.
- **Un temps réel (horloges, `setTimeout`, workers)** : non reproductible, dépend de la machine du joueur, contraire à la règle des graines (`CLAUDE.md`).
- **Ajouter des événements de temps à la trace v2** : changerait un format dont dépend l'écran de jeu (ADR 0023, ADR 0016) ; à décider à part si le besoin se confirme.
- **Un ordonnanceur par niveau** : chaque niveau redéfinirait les règles ; on garde un seul moteur et des paramètres (`infrastructure`).

## Application au centre régional, le 23 décembre 2026 (#137)

Le propriétaire a validé séparément le profil SLURM de 8.1, les demandes de ressources de 8.2 et la relance de 8.3. Les profils sont résolus par Nextflow avec et sans sélection. Aucun travail n'est envoyé à un cluster. En 8.2, la certification refuse les demandes de ressources qui débordent sur le profil par défaut.

En 8.3, `conformance/check-retry.ts` provoque un échec local contrôlé et compare les deux tentatives, les réservations de 4 puis 8 Go et la sortie unique à celles du simulateur. Le seuil de 6 Go est une règle de l'exercice. Le jeu n'invente ni diagnostic système ni code de sortie pour une tentative qui manque de mémoire. La console distingue ce motif simulé du nom du processus qui échoue. Le numéro de tentative interne ne sert jamais de numéro d'entrée Nextflow.

### Limite de l’exécuteur en 8.4

Le 23 décembre 2026, le propriétaire a autorisé `executor.queueSize` dans le profil SLURM. Le réglage porte sur l’ensemble de la file simulée. La valeur résolue est vérifiée avec Nextflow 26.10.7 avec et sans sélection du profil. La durée reste simulée. Le débit de soumission et le cloud attendent leur propre décision.

### Refus de la seconde tâche sur un poste local

Décision du propriétaire du 23 décembre 2026 ([#137](https://github.com/chrstphdm/zeroemit/issues/137), [#209](https://github.com/chrstphdm/zeroemit/pull/209)). Dans le seul cas `second` de la sonde d’admission, `maxForks 1` et `cpus { 5 * task.index }` demandent successivement 5 et 10 CPU sur un poste qui en propose 8. Nextflow 26.10.7 refuse toujours `P (2)` pour cette demande de 10 CPU. Sur six exécutions locales, trois journaux montrent un arrêt avant la soumission de `P (1)`. Les trois autres montrent la soumission et un fichier `r.txt` contenant `P a` suivi d’un saut de ligne. La présence du fichier ne prouve pas que la tâche s’est terminée normalement.

La sonde accepte ces deux seules sorties natives pour ce cas. Elle vérifie la tâche refusée, les capacités et la cause exacte. Le simulateur conserve son ordre déterministe et doit produire le fichier de la première tâche. Les quatre autres cas gardent une comparaison stricte. Aucune modification du moteur, des empreintes ou des niveaux.
