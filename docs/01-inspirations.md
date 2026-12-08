# 01 — Inspirations

On revendique ouvertement nos inspirations, dans le README public et dans l'écran « À propos » du jeu. On reprend des **mécaniques** (des idées de game design, qui ne sont pas protégeables), jamais des **expressions** (code, textes, images, sons, personnages, univers, noms).

## Ce qu'on prend à chaque jeu

| Jeu | Ce qui le rend bon | Ce qu'on en tire pour nf-quest |
| --- | --- | --- |
| [Gitvana](https://gitvana.pixari.dev/) | Vrai outil dans le navigateur (git réel via isomorphic-git), 35 niveaux courts en actes, aucune installation, fonctionne hors ligne | Niveaux courts en actes ; jeu statique, hors ligne, sans compte ; panneau d'état en direct à côté de l'éditeur |
| Jeux Zachtronics (Opus Magnum, TIS-100, SpaceChem) | Une solution est notée sur plusieurs axes (coût, cycles, surface) et comparée à la distribution des autres joueurs par un histogramme ; on rejoue pour optimiser | **Scores multiples** après réussite : durée, heures CPU, coût cloud, nombre de tâches. Histogramme comparé à des solutions de référence (hors ligne). C'est la mécanique centrale des actes HPC et cloud |
| [SQL Murder Mystery](https://mystery.knightlab.com/) (Knight Lab) | Une enquête : chaque requête révèle un indice, la compétence technique fait avancer l'histoire | **La narration portée par les données** : les résultats du pipeline du joueur font avancer l'intrigue |
| [SadServers](https://sadservers.com/) | Un serveur cassé à réparer, façon Capture the Flag | **Niveaux « répare »** : un pipeline qui plante (mémoire, conteneur, chemin, cache) et qu'il faut diagnostiquer dans `work/` |
| Learn Git Branching, Oh My Git! | Visualisation en temps réel de la structure interne pendant qu'on tape | **Visualisation du dataflow** : éléments qui circulent dans les channels, tâches qui s'allument, DAG |
| Flexbox Froggy, CSS Diner | Micro-niveaux, retour visuel instantané | Niveaux d'une minute dans les actes Groovy et opérateurs |
| shapez, Factorio | Tapis roulants, débit, goulots d'étranglement | Métaphore visuelle des channels et du parallélisme ; repérer le process goulot |
| 7 Billion Humans | Un même programme exécuté par de nombreux travailleurs en parallèle | Intuition du parallélisme implicite : une tâche par élément |
| rustlings | Exercices locaux vérifiés à chaque sauvegarde | Mode local (`nf-quest watch`) |

## Gitvana : ce qu'on ne copie jamais

Gitvana est sous licence MIT, mais on ne reprend rien de son expression, pour qu'aucune accusation de plagiat ne tienne :

- **univers** : monastère, moines, quête d'illumination, moine en chef, chat qui juge ;
- **structure narrative** : noms d'actes (Awakening, The Middle Path, Rewriting Reality, The Safety Net, Advanced Techniques, Gitvana), progression en chemin de montagne, évolution du personnage ;
- **forme** : nom en « -vana », pixel art rétro type console portable, sons chiptune, ton d'humour à la Monkey Island ;
- **code** : aucun fichier, aucun composant, aucune structure de niveau copiés ; on ne lit pas son code source pour s'en inspirer pendant le développement.

## Liste blanche (mécaniques génériques, libres)

Niveaux regroupés en actes, éditeur + console, indices progressifs, progression locale sans compte, jeu hors ligne, mode bac à sable, traductions communautaires. Ces mécaniques existent dans des dizaines de jeux éducatifs.

## Ce qui nous distingue (à mettre en avant)

1. **Les scores d'optimisation** façon Zachtronics, absents des jeux d'apprentissage d'outils en ligne de commande : ils collent parfaitement au métier (un pipeline se juge aussi sur son temps et son coût).
2. **La même solution jouée sur trois infrastructures** (local, cluster, cloud) : c'est la promesse de portabilité de Nextflow, rendue jouable.
3. **La narration portée par les résultats du pipeline**, façon enquête.
4. **Le test de conformité** : le simulateur est vérifié contre le vrai Nextflow.
