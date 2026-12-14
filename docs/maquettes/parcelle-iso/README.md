# Maquette — le plan isométrique de la parcelle

Maquette du brief `docs/13-parcelle-isometrique.md` (issue #64). Ce n'est pas le jeu : l'écran de niveau est simplifié autour du plan, qui est le seul élément conçu ici.

Elle consomme l'existant sans le copier :

- **BiomeRenderer** 6.2.0-alpha.0, épinglé sur `d94c0b7`, comme l'ADR 0024 ; uniquement l'API publique ;
- **les terrains** du pack de Zero Emit (PR #63), générés par `packages/game/artwork/build-substrates.mjs` ;
- **l'adaptateur** `biome-adapter.ts` (PR #61) : `projectPlot`, `diffPlot`, `PLOT_OPTIONS` ;
- **les niveaux réels**, chargés par `loadPack`.

## Construire et ouvrir

```bash
pnpm install
pnpm --filter @zeroemit/levels build
node docs/maquettes/parcelle-iso/build.mjs   # clone et construit le moteur épinglé si besoin
npx serve .zeroemit/maquette-parcelle        # ou tout serveur HTTP statique
```

Les commandes en bas de page (« Maquette, pas le jeu ») changent de niveau réel, certifient, fournissent des valeurs traitées d'exemple, simulent l'échec de PixiJS, coupent le décor des terrains et comparent les palettes. `?decor=off` démarre sans décor. `?tint=blend&opacity=0.35` montre la teinte de surface du moteur.

## Ce que la maquette fixe

Les trois réglages du moteur ci-dessous (teinte de surface, densité des taches, étiquettes) sont désormais ceux de l'adaptateur (`PLOT_OPTIONS`, `plotCatalog`) ; la maquette n'en surcharge plus aucun.

- **Vue compacte** dans la colonne de droite, échelle entière (2 pour les plus grandes cartes réelles, 4 colonnes et 2 ou 3 zones) : le pixel art ne tombe jamais entre deux pixels de l'écran.
- **Terrains lisibles** : `surfaceTint: "off"`. La teinte de surface du moteur, même à 35 %, efface le sable et l'argile (`captures/tint-*.png`). Les taches seules disent la pollution.
- **Une tache par tuile polluée** : sans `markerDensity: "sparse"`. Avec, le moteur ne pose qu'un pictogramme par nappe connexe, et une tuile polluée (B03 du niveau 2.1, 12 unités de métaux) n'en montrait aucun.
- **Identifiants en coordonnées de plateau** : lettres de zone d'un côté, numéros de colonne de l'autre. Une étiquette sur chaque tuile cachait les taches des tuiles de devant (le sommet d'une tuile est le bas de sa voisine). L'étiquette complète (`A02 15`) n'apparaît que pour la tuile allumée par la console.
- **Seuil** : un marqueur d'encre (triangle en escalier) dans la face de chaque tuile au-dessus du seuil, jamais sur un sommet partagé ; présentation côté Zero Emit.
- **Décor des terrains** (#83, ADR 0021, amendement du 2026-12-14) : herbe sèche et galets sur le sable, mottes et buissons secs sur l'argile, pierres et lichen sur la roche, roseaux et nénuphars dans le marais, bornes, herbe des joints et rares arbres en zone urbaine. Option `decor` de `projectPlot`, en mode `compact` : un décalque au sol, dessiné avant toutes les taches, le même avant et après traitement (`captures/decor-on.png`, `decor-off.png`, `decor-traitee.png`). Le coin gauche (marqueur de seuil) et le centre restent libres.
- **Fiche** à la place de la légende pendant le survol ou le focus : elle ne couvre jamais un bloc.
- **Double accessible** : un bouton par tuile, posé sur son bloc (grille, une rangée par zone), avec le texte complet du relevé ; focus visible sur le bloc. Les étiquettes et marqueurs sont `aria-hidden`.
- **Certifier n'est pas dépolluer** : la certification pose un bandeau et un léger voile ; les taches ne changent qu'avec des valeurs fournies explicitement, passées par `diffPlot` puis `updateCells`.
- **Sans PixiJS** : le plan HTML en texte prend la place ; la grande vue n'est pas proposée.
- **« Agrandir la parcelle »** : une boîte de dialogue, une seconde instance avec zoom et déplacement, la légende et la fiche à côté ; Échap rend le focus à la pilule.

## Ressources ou capacités manquantes

Publiées sur #64 et dans les issues de BiomeRenderer.

1. La taille d'une tache ne suit pas la charge en style `zones` : elle dépend seulement du nombre de polluants sur la tuile (A03 à 2 unités et B03 à 12 ont la même).
2. Mouvement réduit : l'effet `pulse` (`animate`) l'ignore, et un changement de préférence en cours de session n'est pas appliqué.
3. Pas d'API publique pour obtenir l'image d'un symbole (légende) : la maquette la dessine avec une instance cachée et la copie.
4. ~~Écart des palettes de polluants entre le plan (catalogue) et le Flux (`DESIGN.md`)~~ : tranché (#67) ; le tableau des palettes lit désormais les jetons du jeu et affiche l'accord ligne par ligne.
5. En vue éloignée (une tuile sous ~34 px, niveau de détail 1 et plus), le moteur garde un décor agrandi par groupe de tuiles, trié avec les marqueurs : il peut alors passer devant un marqueur. La maquette n'y descend pas (tuiles de 128 px en vue compacte, 256 px agrandie) ; `verify-substrates.mjs` le signale.

## Captures

Chrome 158, Apple M5, `deviceScaleFactor` 2, niveau 2.1 « Une tuile, puis toutes » (8 tuiles, la plus grande carte réelle). La validation artistique et GPU reste à faire.
