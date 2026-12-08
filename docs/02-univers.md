# 02 — Univers narratif

> **Décision en attente.** Tant qu'un ADR n'a pas tranché, aucun texte narratif n'est écrit dans les niveaux (voir `CLAUDE.md`).

## Critères

Un bon univers doit :

1. **rendre visibles les forces de Nextflow** : le dataflow (des éléments qui circulent), le parallélisme implicite, les conteneurs (reproductibilité, portabilité), la reprise (`-resume`), le passage à l'échelle du poste au cluster puis au cloud sans réécrire le pipeline ;
2. **porter une histoire** en 9 actes, avec un enjeu qui grandit et une révélation finale ;
3. **se dessiner** : la visualisation des channels doit avoir l'air d'appartenir au monde (tapis, courants, canaux…) ;
4. **ne rien devoir à Gitvana** (pas de monastère, de spiritualité, de mascotte animale qui juge) ;
5. **rester générique** pour un projet open source, tout en pouvant faire un clin d'œil discret.

## Les cinq propositions

### A. « Port franc » — la logistique portuaire

Tu hérites d'un port de commerce à l'abandon et tu le remets en marche.

- **Correspondances** : les marchandises sont les données ; les tapis et les grues sont les channels ; les ateliers de quai sont les process ; **les conteneurs maritimes sont les conteneurs logiciels** (la même boîte scellée voyage partout, c'est exactement l'argument de Docker) ; l'entrepôt déjà rempli, c'est le cache de `-resume` ; la capitainerie qui attribue les quais et fait attendre les navires, c'est l'ordonnanceur SLURM ; la flotte affrétée à la demande, avec ses navires à prix cassé qu'on peut vous reprendre à tout moment, c'est le cloud et ses instances spot.
- **Arc** : un quai, puis un port, puis un réseau de ports (cluster), puis une flotte mondiale (cloud). Antagoniste : un concurrent qui fait tout à la main, à coups de scripts bash, et qui ne tient pas la charge.
- **Forces** : la métaphore couvre presque tous les concepts, y compris conteneurs, HPC et cloud. Très visuel.
- **Faiblesses** : éloigné de la biologie ; risque de jeu de gestion plutôt que d'enquête.

### B. « Abysses » — l'expédition océanographique

Tu embarques comme bio-informaticien sur un navire de recherche. Les récifs d'un archipel dépérissent ; il faut comprendre pourquoi.

- **Correspondances** : les échantillons remontés à bord sont les données ; les courants et les tuyaux du laboratoire de bord sont les channels ; les paillasses sont les process ; les caisses scellées de matériel standardisé sont les conteneurs ; la station côtière et son calculateur partagé, c'est le cluster ; le réseau de satellites et de centres de calcul loués, c'est le cloud.
- **Arc** : enquête façon SQL Murder Mystery ; chaque acte produit un résultat (qualité des lectures, taxonomie, abondances, gènes) qui révèle un indice. La cause est découverte à l'acte final.
- **Forces** : vraie histoire, vrai métier de bio-informaticien, enjeu écologique ; clin d'œil marin possible (étoile de mer).
- **Faiblesses** : la métaphore des conteneurs et du cloud est moins naturelle ; il faut un scénario biologique crédible (à faire relire).

### C. « La Brigade » — la cuisine de restaurant

Tu reprends un bistrot au bord de la faillite et tu vises l'excellence.

- **Correspondances** : les commandes sont les éléments ; les postes (garde-manger, poissonnier, saucier) sont les process ; plusieurs commis au même poste, c'est le parallélisme ; la mise en place est un channel de valeur ; le kit recette scellé est le conteneur ; les préparations déjà au frais, c'est `-resume` ; la cuisine centrale avec son planning de fourneaux, c'est le cluster ; les cuisines louées à l'heure, c'est le cloud.
- **Arc** : du service du midi à la franchise. Scores naturels : temps de service, coût des ingrédients.
- **Forces** : universel, drôle, très lisible ; les scores d'optimisation sonnent juste.
- **Faiblesses** : aucun lien avec la biologie ; thème déjà vu dans d'autres jeux.

### D. « Le Delta » — l'hydraulique d'une civilisation

Après une longue sécheresse, tu rebâtis le réseau d'eau d'un delta.

- **Correspondances** : l'eau est la donnée ; les canaux sont les channels ; les moulins sont les process ; une confluence est un `join` ou un `mix` ; un défluent est un `branch` ; les réservoirs sont le cache ; le grand barrage et ses écluses, c'est le cluster ; les nuages (jeu de mots assumé), c'est le cloud.
- **Arc** : un village, une ville, un royaume.
- **Forces** : le mot « flow » rendu littéral ; visuellement superbe.
- **Faiblesses** : les conteneurs n'ont pas d'équivalent évident ; enjeu narratif plus faible.

### E. « Terres vivantes » — l'enquête dans les sols

Les vignes d'une vallée meurent. Tu rejoins un petit laboratoire indépendant d'analyse des sols.

- **Correspondances** : prélèvements de sol, séquençage, puis les étapes réelles d'une analyse de microbiome (contrôle qualité, assemblage, regroupement en génomes, taxonomie, comparaison entre parcelles) ; l'université partenaire et son cluster ; le consortium international et son cloud.
- **Arc** : enquête scientifique, chaque acte apporte une pièce du puzzle.
- **Forces** : le plus proche du vrai travail en métagénomique ; les niveaux ressemblent aux pipelines qu'on écrit vraiment.
- **Faiblesses** : visuellement plus abstrait ; proche du domaine de l'employeur du premier joueur (à garder générique pour l'open source).

## Comparaison

| Critère | A. Port franc | B. Abysses | C. Brigade | D. Delta | E. Terres vivantes |
| --- | --- | --- | --- | --- | --- |
| Dataflow visible | Très bien | Bien | Très bien | Très bien | Moyen |
| Conteneurs | Parfait | Moyen | Bien | Faible | Moyen |
| HPC et cloud | Très bien | Bien | Bien | Moyen | Bien |
| Force de l'histoire | Moyenne | Forte | Moyenne | Moyenne | Forte |
| Lien avec la biologie | Aucun | Fort | Aucun | Aucun | Très fort |
| Risque de déjà-vu | Faible | Faible | Moyen | Faible | Faible |

## Recommandation

Deux options se détachent, selon ce qu'on privilégie :

- **A. Port franc** si la priorité est la pédagogie des concepts : c'est la seule métaphore où conteneurs, HPC et cloud tombent juste sans effort.
- **B. Abysses** si la priorité est l'histoire et l'ancrage bio-informatique : l'enquête donne envie d'aller au niveau suivant.

Une hybridation est possible et prometteuse : **B pour l'histoire** (une enquête océanographique) **avec la logistique de A pour les actes HPC et cloud** (le navire doit faire analyser ses échantillons à terre, au port, puis par une flotte de centres de calcul). À valider avec un prototype de deux niveaux.

## À décider

- [ ] Univers retenu (ou hybride)
- [ ] Nom du jeu, cohérent avec l'univers (vérifier qu'il est libre sur GitHub, npm et en nom de domaine)
- [ ] Direction artistique (à ne pas confondre avec le pixel art rétro de Gitvana)
- [ ] Un personnage guide ? (si oui : humain, pas d'animal qui juge)
