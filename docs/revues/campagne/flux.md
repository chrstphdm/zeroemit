# La vallée et le Flux · Vérification du 23 décembre 2026

**Version HD `61dc113`.** Dans le premier tracé de l’acte 8, le repère du confluent se trouvait dans un champ. La carte montre désormais les deux bras de la rivière. Le repère 8.2 et le tracé du bras est partagent les mêmes coordonnées. La carte reste une feuille de tournée, sans mesure de distance ni calcul de débit.

| Passage | Ce qui est vérifié |
| --- | --- |
| Prologue | La vallée, le retour au pont et le tamis précèdent le premier terme Nextflow. L’essai du tamis donne 10 ou 28 selon le sol. |
| Cartes | Six itinéraires et 37 points. Le premier point de chaque acte reprend la position finale du précédent, y compris au moulin pour 5.6 → 8.1. Échap rend le focus au bouton et préserve le brouillon. Une mission certifiée reste cochée après rechargement. |
| 4.2 → 4.3 | Le drone attend les identifiants au quai. Il démarre une fois, atteint la bouteille, puis reste fixe. La préférence de réduction des animations affiche l’état fixe. Le déplacement relève du récit. Le programme calcule les résultats du tamis. |
| 5.6 | Le Flux montre les étapes DRONE, LAB puis MOBILE. Le script émet trois reçus. Deux portent `sieve`, le troisième `hold`. La trace ne mesure aucun déplacement physique. |
| 8.5 | Les six flacons traités au centre régional appartiennent au calcul. Le prélèvement suivant du drone est rapporté par Rachel après l’intervention. |

## Contrôles reproductibles

Utiliser la [construction HD](../../recette-v1.md) et les variables Chrome de la recette. Préparer un dossier vide pour `RC_SCREENSHOTS`. Le parcours carte attend le décodage du fond de vallée avant la capture.

```sh
node packages/game/browser/campaign.mjs
node packages/game/browser/story.mjs
node packages/game/browser/renderers.mjs
pnpm exec vitest run --maxWorkers=2 packages/game/src/lib/{flow,token,console-replay,routes,field-run,rc-renderer-contract}.test.ts
```

Les 113 tests couvrent notamment les jetons en attente, les entrées de jointure, la correspondance avec les fichiers, les positions de la console et les cartes. Le contrôle des deux moteurs compare les couches des tuiles et, sur trois graines par solution, 4 143 positions du curseur aux lignes observées. Les modes SVG et FlowRenderer restent utilisables. Sur une fenêtre étroite, les graphes longs demandent un défilement dans le Flux ou son agrandissement.

Les captures locales du poste de recette restent dans `.zeroemit/recette-61dc113/` de la copie de test. On y trouve notamment `vallee.png`, `tamis.png`, `map-8-fr-1100.png`, `carte-8.png`, `drone-4.2.png`, `drone-4.3.png`, `flux-5.6.png` et `positions.log`.
