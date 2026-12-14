# 01 — Inspirations

On revendique ouvertement nos inspirations, dans le README public et dans l'écran « À propos » du jeu. On reprend des **mécaniques** (des idées de game design, qui ne sont pas protégeables), jamais des **expressions** (code, textes, images, sons, personnages, univers, noms).

## Ce qu'on prend à chaque jeu

| Jeu | Ce qui le rend bon | Ce qu'on en tire pour Zero Emit |
| --- | --- | --- |
| [Gitvana](https://gitvana.pixari.dev/) | Vrai outil dans le navigateur (git réel via isomorphic-git), 35 niveaux courts en actes, aucune installation, fonctionne hors ligne | Niveaux courts en actes ; jeu statique, hors ligne, sans compte ; panneau d'état en direct à côté de l'éditeur |
| Jeux Zachtronics (Opus Magnum, TIS-100, SpaceChem) | Une solution est notée sur plusieurs axes (coût, cycles, surface) et comparée à la distribution des autres joueurs par un histogramme ; on rejoue pour optimiser | **Scores multiples** après réussite : durée, heures CPU, coût cloud, nombre de tâches. Histogramme comparé à des solutions de référence (hors ligne). C'est la mécanique centrale des actes HPC et cloud |
| [SQL Murder Mystery](https://mystery.knightlab.com/) (Knight Lab) | Une enquête : chaque requête révèle un indice, la compétence technique fait avancer l'histoire | **La narration portée par les données** : les résultats du pipeline du joueur font avancer l'intrigue |
| [SadServers](https://sadservers.com/) | Un serveur cassé à réparer, façon Capture the Flag | **Niveaux « répare »** : un pipeline qui plante (mémoire, conteneur, chemin, cache) et qu'il faut diagnostiquer dans `work/` |
| Learn Git Branching, Oh My Git! | Visualisation en temps réel de la structure interne pendant qu'on tape | **Visualisation du dataflow** : éléments qui circulent dans les channels, tâches qui s'allument, DAG |
| Flexbox Froggy, CSS Diner | Micro-niveaux, retour visuel instantané | Niveaux d'une minute dans les actes Groovy et opérateurs |
| shapez, Factorio | Tapis roulants, débit, goulots d'étranglement | Métaphore visuelle des channels et du parallélisme ; repérer le process goulot |
| 7 Billion Humans | Un même programme exécuté par de nombreux travailleurs en parallèle | Intuition du parallélisme implicite : une tâche par élément |
| rustlings | Exercices locaux vérifiés à chaque sauvegarde | Mode local (`zeroemit watch`) |
| Oxygen Not Included | L'eau polluée passée au tamis devient de l'eau, mais garde ses germes : il faut un second traitement | **Traitements en chaîne et résidus** : chaque station laisse quelque chose à traiter ensuite |
| pipelain (projet GitHub non publié) | Optimiser des pipelines pour obtenir produits et sous-produits | Confirme l'intérêt des sous-produits comme mécanique d'optimisation |

## Terra Nil : même thème, autre jeu

[Terra Nil](https://store.epicgames.com/p/terra-nil-508d16) (Free Lives, Devolver Digital, 2023) est un « city builder inversé » : on restaure une terre toxique (sol, eau, biomes, animaux), puis on recycle ses bâtiments. C'est le jeu connu le plus proche par le thème. On ne lui reprend rien :

- ni ses images ni son rendu peint, ni son interface, pas de biomes à débloquer ni d'animaux réintroduits, pas de machines posées sur le terrain, pas de recyclage final des bâtiments ;
- notre mécanique est l'écriture de code, notre progression est le passage à l'échelle.

Depuis l'ADR 0021, notre parcelle se dessine en blocs isométriques, avec ses terrains et un décor discret ; depuis l'ADR 0025, ces blocs sont illustrés en haute définition. La vue isométrique en blocs est un genre partagé par de nombreux jeux, qui n'appartient ni à Terra Nil ni à Gitvana ; on n'y reprend aucune image de l'un ou de l'autre. Contrairement à Terra Nil, pas de paysage peint continu ni de carte qui reverdit : des blocs isolés sur fond neutre, dont seuls les polluants disparaissent.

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
2. **La compétition entre joueurs, vérifiable** : les solutions sont rejouées sur des cartes cachées, sans serveur (`11-classement.md`).
3. **La même solution jouée sur trois infrastructures** (local, cluster, cloud) : c'est la promesse de portabilité de Nextflow, rendue jouable.
4. **Chaque concept naît d'un problème visible** sur la carte, et la carte se nettoie au rythme des tâches.
5. **Le test de conformité** : le simulateur est vérifié contre le vrai Nextflow.

Les jeux éducatifs où l'on « programme un robot qui nettoie » sont nombreux ; ils enseignent des déplacements impératifs. Zero Emit enseigne le dataflow et un vrai langage de workflow.
