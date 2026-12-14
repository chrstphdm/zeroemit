# 0024 — Adaptateur de parcelle vers BiomeRenderer

- Statut : accepté (2026-12-14, par l'utilisateur)
- Date : 2026-12-14

## Contexte

Les ADR 0021 (direction isométrique, PR #50) et 0022 (frontières, PR #54) sont en cours de consolidation. Le moteur externe BiomeRenderer V6.2 permet catalogues, packs de ressources et mises à jour explicites. Le premier consommateur doit vérifier ce contrat avant de remplacer le plan de jeu actuel.

## Décision

- Projection pure dans packages/game/src/lib/biome-adapter.ts, sans import de BiomeRenderer en production, sans modification de packages/levels ou packages/sim. Le format YAML reste inchangé.
- Une cellule par identifiant de tuile ; zones existantes triées en lignes, numéros en colonnes, trous conservés. Si un identifiant 00 existe (autorisé par le schéma), la première colonne est 0, sinon 1. Les cellules et les détails sont indépendants des données originales.
- Les terrains et polluants conservent leurs identifiants, valeurs et libellés bilingues. Les sprites sont une association graphique, non une conversion métier. Les valeurs non représentables comme entiers sûrs sont refusées sans arrondi. Le seuil reste une donnée de l'application, jamais une référence de teinte par polluant.
- Catalogue provisoire : sand/clay/rock/urban utilisent le sol nu, marsh le lac. Ils sont distingués par les identifiants et détails, pas par l'art. Pas de décoration qui suggère un autre substrat ; les décors viendront du pack de Zero Emit (ADR 0021, amendement du 2026-12-14, issue #78). Ces références ne satisfont pas encore le dessin des cinq terrains de l'ADR 0021. La palette du moteur retenue par l'utilisateur (métaux gris, etc.) est proposée pour l'essai ; l'arbitrage avec DESIGN.md et ADR 0021 est nécessaire avant intégration visuelle.
- La carte représente exactement les données fournies. lit n'affecte que highlight. Une certification, un view ou une sortie console ne démontre pas à lui seul un changement de concentration. La récompense symbolique de fin de niveau sera traitée séparément ; aucune remise à zéro implicite. Les valeurs traitées devront provenir d'un état métier explicite.
- Diff entre projections : setScene si la topologie ou les identifiants changent ; updateCells pour valeurs, terrain ou surbrillance ; aucun travail si rien ne change. Le seuil et la certification restent côté hôte. Changement de langue ou de catalogue : recréer l'instance ou convenir d'une API de remplacement ultérieure.
- Contrat indépendant vérifié contre le SHA d94c0b77b7731cef158352fc4e6e7ee5e1ee709e public (BiomeRenderer 6.2.0-alpha.0, PR #12). Compilation des types réels et inspection de toutes les cartes du pack. Pas de dépendance npm de production, pas de fork, pas de copie du moteur. Le SHA est temporaire ; remplacer par une version publiée et lockée avant intégration.

## Amendements

### 2026-12-14 (acceptation)

- **Terrains** : le catalogue provisoire (sol nu, lac) est remplacé par le pack des cinq terrains de Zero Emit (PR #63, `docs/terrain-pack.md`, `substrateCatalog`). Les références de BiomeRenderer restent des replis déclarés pour les frames non fournies.
- **Palette** : arbitrée. Les jetons de Zero Emit prennent les couleurs du catalogue de BiomeRenderer, métaux en gris argent `#a9b5c8` (#67, ADR 0021 amendé, `DESIGN.md`), puis en rouille `#c8612b` (ADR 0025, amendement du 2026-12-14).
- **Présentation** : le brief `docs/13-parcelle-isometrique.md` et la maquette (`docs/maquettes/parcelle-iso/`) recommandent `surfaceTint: "off"`, une tache par tuile polluée (sans `markerDensity: "sparse"`) et `labels: false`. Ces réglages restent à appliquer dans `PLOT_OPTIONS` et le catalogue, dans une PR dédiée.
- **Inchangé** : pas de dépendance de production avant une version publiée et verrouillée du moteur ; validation artistique et GPU à faire (#64).

### 2026-12-14 (réglages de présentation)

- **Appliqués** : `PLOT_OPTIONS` passe à `labels: false` et `surfaceTint: "off"` ; le catalogue ne déclare plus `markerDensity: "sparse"` (hydrocarbures, métaux). Le jeu dessine les identifiants ; chaque tuile polluée montre sa tache. Le contrat contre le moteur épinglé (`d94c0b7`) accepte toujours les 29 niveaux. La maquette n'a plus de surcharge propre.

## Conséquences

DepartureBand, App et le rejeu sont inchangés. Cette PR ne change pas le site déployé. Restent à faire : consolidation des PR parentes du moteur, vérification GPU, vrai pack graphique des cinq terrains, brief impeccable shape/audit/polish, vue isométrique optionnelle avec alternative clavier/texte, synchronisation des surbrillances et du résultat métier réel. Comparer les coûts au nombre de tuiles des niveaux réels avant d'optimiser.

## Options écartées

- Convertir les valeurs selon les couleurs, déduire une dépollution d'un résultat de vérification ou introduire le métier dans BiomeRenderer.
- Modifier le schéma des niveaux pour les besoins d'un atlas.
- Ajouter immédiatement une dépendance alpha au build de production ou remplacer DepartureBand avant validation.

Suivi #60 ; coordination #50, #53/#54, #55/#56, chrstphdm/biomerenderer#12 et #16.
