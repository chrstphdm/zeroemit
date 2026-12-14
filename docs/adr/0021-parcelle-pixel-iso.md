# 0021 — La parcelle en pixel art isométrique

- Statut : accepté (essai, à confirmer sur une maquette) ; le pixel art est remplacé par l'ADR 0025 (illustration haute définition)
- Date : 2026-12-11
- Remplace en partie : ADR 0006 (« esthétique de tableau de bord de données ») et ADR 0020 (« ni décor »)

## Contexte

Le style 16 bits (ADR 0020) a rendu le plan de la parcelle et les jetons plus vivants, mais le plan reste un tableau : des cases et des motifs répétés.

L'utilisateur a apporté des exemples de terrains et de polluants en pixel art isométrique. On y voit :

- des tuiles en bloc, avec leur tranche de terre ;
- du sol, de l'eau, de l'herbe, des roseaux et des arbres ;
- des polluants que l'on reconnaît à leur forme : flaque noire au reflet irisé, rouille orange, confettis de plastique, nappe violette, mousse blanche.

Il juge que c'est ce qui séduira les joueurs, et demande de l'adopter.

Deux règles s'y opposaient :

- **« Ne pas imiter Terra Nil » (CLAUDE.md, `01-inspirations.md`)** : pas de paysage qui reverdit, pas de biomes. C'était une précaution d'identité, pas une contrainte de licence. Le pixel art isométrique est un genre partagé par des centaines de jeux. Il n'appartient ni à Terra Nil, qui est peint en 3D, ni à Gitvana.
- **ADR 0020** : le style 16 bits ne devait servir qu'aux données, sans aucun décor.

## Décision

### Ce qui change

- **Le plan de la parcelle se dessine en pixel art isométrique.**
  - Chaque tuile est un bloc vu de trois quarts, avec sa tranche de terre.
  - Le dessus montre son terrain :
    - le **sable** : un grain clair ;
    - l'**argile** : une terre brune craquelée ;
    - la **roche** : des dalles grises ;
    - le **marais** : de l'eau et des roseaux ;
    - l'**urbain** : des dalles et des bordures.
  - Un décor discret (herbe, roseaux, pierres, quelques arbres en bord de plateau) est permis. Il ne porte aucune donnée et ne cache jamais un polluant.
  - Les cinq terrains du glossaire restent ceux du jeu : on n'en ajoute pas pour le décor.
- **Les polluants deviennent des taches, et chaque polluant a sa forme :**
  - les **hydrocarbures** : une flaque noire au reflet irisé ;
  - les **métaux** : des éclats gris argent (`#a9b5c8`, catalogue de BiomeRenderer ; amendement du 2026-12-14), puis de la rouille `#c8612b` (ADR 0025, amendement du 2026-12-14) ;
  - les **microplastiques** : des confettis ;
  - les **solvants** : une nappe violette ;
  - les **polluants éternels** : une mousse blanche.

  La taille de la tache suit la charge. La forme, et pas seulement la couleur, dit quel polluant est là (WCAG 2.2 AA). La valeur exacte reste dans la fiche de la tuile et dans le texte lu par les lecteurs d'écran.
- **Dépolluer se voit sur la carte :**
  - les taches s'effacent ;
  - une tuile traitée retrouve l'aspect propre de son terrain.

  C'est la récompense du joueur. Un niveau ne dépollue que ce que son code a vraiment traité, sauf la récompense de fin de niveau déjà prévue par l'ADR 0020.

### Ce qui ne change pas

- **Ne rien copier de Terra Nil :**
  - ni ses images, ni son rendu peint ;
  - ni son interface ;
  - ni ses machines posées sur le terrain ;
  - ni sa mécanique : biomes à débloquer, animaux à réintroduire, recyclage final des bâtiments.

  Notre mécanique reste l'écriture de code, et notre progression le passage à l'échelle.
- **Ne rien copier de Gitvana :**
  - ni son univers : monastère, moines, chat juge, chemin de montagne ;
  - ni son personnage, ni ses images.

  Le pixel art isométrique n'en fait pas partie.
- **Pas d'animal mascotte, ni de personnage dessiné sur la carte** (`PRODUCT.md`).
- **Les données gardent leur exactitude :**
  - le seuil, les totaux et le score restent lisibles ;
  - le plan reste un plan : une tuile par identifiant, une rangée par zone.

## Amendements

### 2026-12-14 (brief `docs/13-parcelle-isometrique.md`, issue #64)

- **Métaux en gris argent** `#a9b5c8`, la couleur du catalogue de BiomeRenderer, au lieu de la rouille orange des exemples. `DESIGN.md` suit.
- **Rendu** : le plan est dessiné par BiomeRenderer, via l'adaptateur de Zero Emit (ADR 0024, PR #61), avec les terrains du pack de Zero Emit (PR #63). Si PixiJS ne s'initialise pas, le plan HTML actuel reste affiché.
- **Certifier n'est pas dépolluer.** La récompense de fin de niveau est symbolique : de la présentation, sans changer les concentrations. Les taches ne rétrécissent que si le jeu fournit explicitement de nouvelles valeurs. Le seuil et la certification sont de la présentation côté Zero Emit, jamais des règles du moteur.
- ~~**Pas de décor en première version**~~ : levé le 2026-12-14 (amendement suivant).

### 2026-12-14 (décor par terrain, issue #78)

La validation de BiomeRenderer 6.3.1 (#64, PR #76) montre que la parcelle perd la richesse des exemples surtout faute de décor. La règle « pas de décor en première version » est levée. Le décor discret décrit plus haut est permis dès la première version, aux conditions suivantes :

- **Un décor propre à chaque terrain, dessiné pour Zero Emit** dans le pack des terrains (`build-substrates.mjs`, `docs/terrain-pack.md`) :
  - le **sable** : touffes d'herbe sèche, galets ;
  - l'**argile** : mottes, herbe rase ;
  - la **roche** : pierres, lichen ;
  - le **marais** : roseaux ;
  - l'**urbain** : bornes, bordures, rares arbres d'alignement.

  On n'utilise pas les décors de l'atlas de référence de BiomeRenderer (les rochers gris du sol nu couvrent les taches et ne disent pas notre terrain).
- **Il ne cache jamais une tache, un identifiant ni un marqueur** : il reste sur les tuiles sans polluant ou en bord de tuile, et la vérification dans Chrome le prouve avec les cinq polluants.
- **Il ne porte aucune donnée et ne change pas avec elles** : placé par une graine fixe par tuile, il est le même avant et après traitement. Dépolluer efface les taches ; la carte ne « reverdit » pas (Terra Nil).
- **Il ne prend pas la forme d'un polluant** : rien de noir irisé, de gris argent, de violet ni de blanc mousseux en décor.
- **Ni personnage, ni animal, ni machine, ni bâtiment** (ADR 0020, `PRODUCT.md`).
- **Il se coupe** : un réglage d'affichage le retire (lisibilité, mouvement réduit si un décor s'anime).

## Conséquences

- Le plan gagne une vraie séduction de jeu vidéo et un moment fort : voir sa carte redevenir propre.
- Le plan isométrique prend plus de place que la grille actuelle. Il faudra le cadrer dans la colonne de droite et prévoir une vue plus grande (comme « Agrandir le flux »).
- Les images à produire sont nombreuses : cinq terrains, cinq polluants à plusieurs tailles, le décor. Elles devront être dessinées pour le projet ou générées sous une licence compatible avec celle du contenu (ADR 0004). L'origine de chaque image sera notée.
- Les règles de `CLAUDE.md`, `PRODUCT.md`, `01-inspirations.md`, `02-univers.md` et `10-risques-questions.md` changent dans la même PR.
- Les jetons du Flux et la fiche d'une tuile gardent le style de l'ADR 0020 pour l'instant. Leurs motifs de polluants suivront les taches si la maquette le justifie.

## Options écartées

- **Rester sur le style de l'ADR 0020** : propre, mais trop proche d'un tableau de bord pour séduire.
- **Des terrains de forêt, de champ et d'eau libre, comme dans les exemples** : il faudrait changer le glossaire et les niveaux. On dessine plutôt nos cinq terrains à la manière de ces exemples.
- **Un rendu peint ou en 3D** : trop proche de Terra Nil, et coûteux à produire.
