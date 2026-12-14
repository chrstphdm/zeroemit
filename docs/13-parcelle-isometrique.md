# 13 — Le plan isométrique de la parcelle (brief)

Brief de conception (`/impeccable shape`) du plan isométrique de la parcelle (ADR 0021 ; illustré en haute définition depuis l'ADR 0025), confirmé par l'utilisateur le 2026-12-14 avec ses corrections. Suivi : issue #64. Ce document fixe l'intention ; la maquette (`docs/maquettes/`) et l'intégration viendront ensuite, chacune dans sa PR.

## 1. Pour qui, pour quoi

- **Qui** : le joueur débutant, sur l'écran de niveau (mode Operate, voir `12-ecran-de-jeu.md`). Il lit la consigne, regarde sa parcelle, écrit son code, lance, lit la console.
- **Ce que le plan lui dit**, sans ouvrir de fiche : quelles tuiles sont polluées, par quoi (la forme de la tache), lesquelles dépassent le seuil, quelle tuile nomme la ligne de console qu'il survole.
- **Ce qu'il y gagne** : une parcelle qui donne envie, et une récompense visible quand son code a vraiment traité des tuiles. Le code reste le héros de l'écran ; le plan est son terrain.

## 2. Direction retenue

- **Moteur** : BiomeRenderer (PixiJS 8.23.0), consommé par l'adaptateur de Zero Emit (`biome-adapter.ts`, PR #61, ADR 0024). Pas de nouveau moteur, pas de catalogue concurrent.
- **Images** : les cinq terrains du pack de Zero Emit (pixel art généré par code, atlas PNG, PR #63, `docs/terrain-pack.md`), à redessiner en illustration haute définition dans le style du pack Disgusting (ADR 0025, issue #91) ; les taches, nappes, intensités et pictogrammes des polluants viennent de l'atlas de référence de BiomeRenderer, avec ses couleurs, sauf les métaux en rouille `#c8612b` (ADR 0025, amendement du 2026-12-14). Ressources supplémentaires éventuelles : par un pack de ressources (BiomeRenderer V6.1.1), propre à Zero Emit.
- **Décor discret par terrain** (amendement du 2026-12-14 de l'ADR 0021, issue #78, qui lève l'ancienne règle « aucun décor en première version ») : dessiné dans le pack de Zero Emit, jamais sur une tache, un identifiant ou un marqueur, identique avant et après traitement, désactivable.
- **Autour du canvas, du HTML** : le score, le seuil, la légende, les marqueurs de seuil et de certification, et le double accessible. Le reste de l'écran ne change pas ; le Flux, ses jetons et la fiche gardent le style de l'ADR 0020.

## 3. Place dans l'écran

- **Vue compacte** : en haut de la colonne de droite, à la place du bandeau de départ actuel. Cadrée automatiquement, sans zoom ni déplacement. Les identifiants de tuiles sont lisibles ; la surbrillance suit la console ; un clic ou Entrée sur une tuile ouvre la fiche existante (valeurs exactes).
- **« Agrandir la parcelle »** : une pilule discrète ouvre une grande vue (comme « Agrandir le flux ») avec zoom et déplacement (gestes de BiomeRenderer), la légende complète et la fiche à côté. Échap la ferme et rend le focus à la pilule.

## 4. Volumes réels

Mesurés sur le pack réel (29 niveaux, `loadPack`, 2026-12-14) : 1 à 8 tuiles par carte (3 ou 6 le plus souvent, 8 pour un seul niveau), 3 zones et 4 colonnes au plus. Le plan tient donc toujours entier dans la vue compacte, à l'échelle 1. Des cartes de centaines de tuiles aux actes HPC et cloud restent une hypothèse d'évolution, pas un besoin : on ne conçoit rien pour elles maintenant.

## 5. Données, seuil, certification

- **Le plan montre exactement les données fournies** par le jeu (`projectPlot`). La taille et l'intensité d'une tache suivent la charge ; la valeur exacte est dans la fiche et dans le texte accessible.
- **Le seuil et la certification sont de la présentation côté Zero Emit**, jamais des règles de BiomeRenderer. Le marqueur « au-dessus du seuil » et le marqueur « certifiée » se posent en HTML au-dessus du canvas (positions données par `worldToScreen`), avec une forme et un texte, pas seulement une couleur. Le vert reste réservé à la certification (The One Action Colour Rule).
- **Certifier n'est pas dépolluer.** Deux choses distinctes :
  - la **récompense symbolique** de fin de niveau (le tampon, le marqueur « certifiée », un léger voile sur le plan) : de la présentation, elle ne touche pas aux concentrations ;
  - la **dépollution réelle** : seulement quand le jeu fournit explicitement de nouvelles valeurs (un état métier issu du code du joueur). Alors, et seulement alors, l'adaptateur calcule le lot et `updateCells` le reçoit ; les taches rétrécissent ou s'effacent.
  - Jamais de remise à zéro implicite, jamais de valeurs déduites d'une vérification réussie, d'un `view` ou d'une ligne de console.

## 6. États

| État | Ce qu'on voit |
|---|---|
| Avant l'exécution | La parcelle polluée, marqueurs de seuil posés |
| Ligne de console survolée | La tuile nommée en surbrillance (`highlight`), et sa case dans le double accessible |
| Tuile au focus ou au survol | Contour de focus en HTML au-dessus du bloc, fiche ouverte |
| Niveau certifié | Récompense symbolique ; les données ne changent pas |
| Valeurs traitées fournies par le jeu | `updateCells` : les taches suivent les nouvelles valeurs |
| PixiJS ne s'initialise pas | Le plan HTML accessible actuel (`DepartureBand`) prend la place ; pas d'erreur visible au joueur, une ligne en sourdine le dit |
| Mouvement réduit | Comportement de BiomeRenderer (voir section 8) ; rien de plus côté Zero Emit |

## 7. Accessibilité

Le canvas n'est pas lisible par un lecteur d'écran. Le double HTML est obligatoire et toujours présent : la grille des tuiles (une rangée par zone), atteignable au clavier, chaque tuile avec son identifiant, son terrain, ses polluants et ses valeurs, et l'état du seuil ; la fiche actuelle. Le focus clavier se voit sur le canvas (contour HTML posé au-dessus du bloc). La forme de la tache et le texte, jamais la couleur seule, disent le polluant (WCAG 2.2 AA).

## 8. Contraintes

- **Mouvement réduit** : à la charge de BiomeRenderer, pas dupliqué dans Zero Emit. Constat sur la V6.2 (`d94c0b7`) : les effets ambiants et la transition de niveau de détail respectent `prefers-reduced-motion` ; l'effet `pulse` (option `animate`) l'ignore, et un changement de préférence en cours de session n'est appliqué qu'à la recompilation suivante. Signalé dans une issue de BiomeRenderer.
- **Dépendance** : BiomeRenderer est une alpha épinglée par SHA ; pas de dépendance de production avant une version publiée et verrouillée (ADR 0024).
- **Validation artistique et GPU** : à faire, dans Chrome, sur nos cinq terrains avec les cinq polluants.

## 9. Décisions ouvertes

- **Couleurs des polluants entre le plan et le reste de l'écran.** Le plan prend les couleurs du catalogue de BiomeRenderer (hydrocarbures `#30334a`, métaux `#a9b5c8`, microplastiques `#f38cc9`, solvants `#b66cf4`, polluants éternels `#c4f9ef`). Les jetons du Flux, la fiche et la légende gardent les couleurs de `DESIGN.md` (métaux `#7b4fa0` violet, solvants `#e2b21c` jaune…). Sur un même écran, le violet dirait « métaux » dans le Flux et « solvants » sur le plan. La maquette montre les deux côte à côte ; l'utilisateur tranchera (aligner les jetons sur le catalogue, ou l'inverse).
- **Forme de la récompense symbolique** sur le plan isométrique (voile, marqueur, durée) : à proposer dans la maquette.
