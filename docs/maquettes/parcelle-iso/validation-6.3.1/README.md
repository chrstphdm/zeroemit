# Validation graphique de BiomeRenderer 6.3.1 dans Chrome (2026-12-14)

Moteur : BiomeRenderer `6.3.1-alpha.0`, commit `0569c4f6` (chrstphdm/biomerenderer#20), PixiJS 8.23.0. Navigateur : Chrome 158 sur Mac, WebGL réel (`ANGLE Metal Renderer: Apple M5`), mêmes résultats en fenêtre et sans fenêtre. Référence : V5.9 (`main` de BiomeRenderer, `prototype/demo.html`). Aucune dépendance de production ; rien ici n'est livré.

## Résultats

| Contrôle | Résultat |
|---|---|
| Parité V5.9 → V6.3.1 (scène « cinq signatures », options par défaut de la démo V5.9, catalogue intégré) | Conforme : écart fort sur 0,1 % des pixels (fond du cadre), dessin identique (`01`, `02`). |
| Maquette Zero Emit sur 6.3.1 au lieu de 6.2 (`d94c0b7`) | Identique au pixel près sur les cinq vues (compacte, fiche, certifiée, agrandie, repli HTML) ; mêmes libellés accessibles, aucune erreur (`04`). |
| Contrat de l'adaptateur contre 6.3.1 | Types OK ; `inspectScene` accepte les 29 niveaux. Seul écart : le test vérifie la version épinglée (6.2). |
| Mouvement réduit, dynamique (#17) | Conforme. Sans préférence : 8 images distinctes sur 8 captures (pulse, reflets). Préférence activée en cours de session : 1 image distincte (fixe). Préférence levée : animation rétablie. Préférence active avant la création : fixe. |
| Taille selon la valeur (#18) | Conforme à la doc : 1 < 6 < 10 pour une référence de 10 (`07`, `08`). Limite : sous 40 % de la référence, tout prend la taille minimale (1 et 3 identiques ; hydrocarbures 2 et 3 identiques pour une référence de 12). Référence invalide (0) refusée avec un message clair. |
| `renderFrame` (#19) | Conforme : dimensions exactes (cadre ×2), pixels opaques, 0,2 à 10 ms ; frames du pack Zero Emit compris ; nom inconnu et échelles 9 ou 1,5 refusés (`09`). |
| Fuites | Pas de fuite du moteur : après 200 cycles create/setScene/destroy, 0 canvas, nœuds et écouteurs revenus à leur niveau. Le tas croît d'environ 10 Ko par cycle : PixiJS compile un shader `graphics` numéroté par application et le garde (même chose avec le catalogue intégré). Conséquence pour le jeu : réutiliser une instance (`setScene`/`updateCells`) au lieu d'en recréer une par niveau. 100 `setScene` et 300 `updateCells` sur une instance : pas de croissance notable. |

## Richesse graphique : où elle s'est perdue

La richesse de V5.9 (`01`, `03`) vient de quatre choses : des décors propres à chaque biome (arbres, rochers, herbes, blé), des raccords entre biomes (rives), des halos autour des nappes (teinte de surface avec fusion et bords irréguliers) et l'intensité selon la quantité. Le moteur 6.3.1 les rend toutes à l'identique.

Sur une parcelle Zero Emit, la plupart disparaissent, pour trois raisons :

1. **Pas de décors dans le pack Zero Emit.** Le pack fournit les sols et les raccords des cinq terrains, aucun décor. Avec `decoration: "full"`, le moteur se replie sur les décors du terrain de référence « sol » : quelques rochers gris qui couvrent les taches (`05`). Les options ne peuvent pas recréer cette richesse : il faut des images.
2. **Teinte de surface coupée** (`surfaceTint: "off"`, #72), parce qu'elle délavait les textures plates des terrains. Les halos, la fusion et les bords irréguliers en dépendent : sans teinte, ces trois options n'ont aucun effet (captures identiques à l'octet). `segments` à 35 % rend les zones mais teinte les tuiles entières (`06`).
3. **Échelle** : 3 à 8 tuiles au lieu de 192 ; les raccords (actifs par défaut) restent discrets à cette taille.

Pistes, sans nouvelle fonctionnalité du moteur, à arbitrer par le propriétaire :

- dessiner des **décors originaux par terrain** dans le pack Zero Emit (familles `decor/ze-*` déjà prévues par les packs 6.1.1), compacts et placés hors des emplacements des taches ;
- rechercher un **réglage de teinte** qui garde les halos sans délaver les sols (faible opacité, `tintFloor`, références par couche), à juger sur captures ;
- revoir la règle « pas de décor en v1 » du brief (`docs/13-parcelle-isometrique.md`) si l'option décors est retenue.

## Méthode

Banc Vite hors dépôt : moteur 6.3.1 construit depuis `0569c4f6`, adaptateur et pack de terrains de `main`, scripts Chrome (puppeteer-core) pour les captures, l'émulation de `prefers-reduced-motion` (CDP), les métriques de tas, de nœuds et d'écouteurs, et un instantané du tas. Les comparaisons au pixel sont faites dans un canevas. La validation artistique reste celle du propriétaire.
