# Disgusting V2 — contrat HD expérimental

Suite de #75/#77 : #80, BiomeRenderer #21/#22 (V6.4 alpha, SHA 63f7bff). Les masters V2 restent inchangés. Le script de vérification génère trois manifestes combinés contenant les 400 terrains et 26 slots de matière/objets, avec la densité déclarée sur les nouveaux frames. Le pack standard V6.3.1 ×1 et ses tests restent inchangés ; le nouveau contrat ne vaut que pour la branche V6.4.

```sh
node packages/game/artwork/build-substrates.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-v2.mjs .zeroemit/disgusting-v2
node packages/game/artwork/verify-disgusting-hd.mjs .zeroemit/disgusting-v2 .zeroemit/biomerenderer
```

La CI utilise le moteur épinglé, compare les inspections, commandes, rectangles du culling et indices visibles à trois densités, pour les 528 plans de V2 et 12 plans supplémentaires sur une carte mixte avec trou. Elle produit les trois manifestes et atlas prêts à charger avec ce moteur expérimental. Les risques/objets restent explicitement fournis. Le GPU réel, les collisions entre objets logiquement grands, la qualité du rendu et le coût mémoire sont à vérifier dans Chrome. Ni dépendance ni changement de production.
