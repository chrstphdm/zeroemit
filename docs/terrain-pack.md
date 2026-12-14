# Pack graphique des terrains Zero Emit — proposition

Cinq familles originales, générées en pixels RGBA par `packages/game/artwork/build-substrates.mjs`, sans dépendance ni image tierce. Ce pack est propre à Zero Emit ; BiomeRenderer n'a pas à connaître ses terrains.

| Famille | Texture | Palette |
|---|---|---|
| sand | grains et rides légères | sable clair |
| clay | fissures irrégulières | brun terre cuite |
| rock | fractures en grandes dalles | gris minéral |
| marsh | eau peu profonde et îlots de végétation | vert grisé |
| urban | pavés réguliers et bordure | gris urbain |

Géométrie 64×32, tranche 15 px, frames 80×64, ancrage (40,20). 160 frames sol (5×4 variantes×4 masques de bords×2 états grille), 240 transitions (20 paires orientées×4 directions×3 variantes). Les textures sont dessinées dans les coordonnées de surface, sans décor dépassant la tuile. Les transitions utilisent un mélange de couleurs et ne représentent aucun phénomène physique.

```bash
node packages/game/artwork/build-substrates.mjs
node packages/game/artwork/verify-substrates.mjs
```

Le second script requiert le build du moteur épinglé, comme la CI du contrat. Ouvrir .zeroemit/terrain-pack/preview.html (autonome). Le dossier généré contient le PNG, son manifeste, une planche et une composition hors PixiJS. Le workflow publie ces fichiers en artefact. Aucun changement de dépendance de production, aucun changement de DepartureBand ou du schéma YAML.

`substrateCatalog(lang)` sélectionne les nouvelles familles ; le consommateur doit fournir simultanément le manifeste correspondant via assetPack. Les références sol/lac restent des fallbacks déclarés pour les slots non fournis. Le pack n'inclut pas encore de décors, et pas de polluants (couverts par l'atlas de référence). L'adaptateur désactive les décors tant que ceux de Zero Emit ne sont pas dessinés : ils viendront dans ce pack, un par terrain, aux conditions de l'amendement du 2026-12-14 de l'ADR 0021 (issue #78) ; les décors de l'atlas de référence ne sont pas utilisés. Les raccords et textures doivent être revus dans Chrome avec les cinq polluants avant adoption. La planche ne constitue pas un test GPU. Le générateur et les images originales relèvent de la licence du code Apache-2.0 ; pas de copie d'art tiers.

Suivi #62, dépend de #61 et de chrstphdm/biomerenderer#12. Pas de publication ni de fusion automatique.
