# Zero Emit — Disgusting V2 (atelier artistique)

Ce pack remplace le dessin procédural de la V1 par 16 masters originaux : cinq matières et onze objets distincts. Trois slots par matière (base, miroir, variante assombrie), un slot par objet : 26 frames. Les variantes sont dérivées, pas des créations indépendantes. Les masters ont été isolés et nettoyés à partir d'une planche générée pour Zero Emit ; aucune texture web n'a été copiée. Le source reproductible est `masters-4x.png` (768 × 704, RGBA), SHA-256 `6023b388e9a2c49c32425b57f85f21991af05c9aaf503d9277c505bff22ebed6`. L'image générative initiale et le script Python de préparation sont fournis pour provenance dans le kit local ; le build de dépôt ne dépend que du PNG calibré et de Node.

## Commandes depuis la racine du dépôt

```sh
node packages/game/artwork/build-substrates.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-v2.mjs .zeroemit/disgusting-v2
node packages/game/artwork/verify-disgusting-v2.mjs .zeroemit/disgusting-v2 .zeroemit/biomerenderer
```

La dernière commande nécessite le build du moteur épinglé à `0569c4f6` (comme la CI dédiée). `combined-v2-manifest.json` compose les 400 frames existantes et les 26 nouvelles, deux pages externes. Le moteur actuel n'accepte **que ×1** : les tailles de frames et d'ancres constituent sa géométrie. `resolution-study.json` décrit les images ×2/×4 pour expérimentation, pas des manifests de production. La galerie compare à dimensions CSS logiques constantes, sans PixiJS.

## Frontières et limites

- Les matériaux remplacent les slots `symbol/<référence>` en mode zones, sans modifier la palette canonique du jeu. Les nappes et autres styles restent les ressources précédentes ; les amas ne couvrent pas encore toute la parcelle. Un repérage exact et textuel demeure nécessaire, les formes ne sont pas des indicateurs de toxicité.
- Les onze objets sont des familles graphiques distinctes. Le jeu doit déclarer les objets à transmettre dans `SceneCell.objects` ; aucun objet n'est automatiquement inféré d'une concentration, d'une certification ou d'un script. Un objet peut subsister quand une couche est absente. Les symboles de danger générés sont stylisés et ne remplacent jamais une signalétique réglementaire ni un avertissement textuel. Déclarer explicitement le danger concerné. Dans `map`, le moteur masque les objets par conception.
- Aucun changement des scénarios, du modèle YAML, des règles, de FlowRenderer, des décorations Claude ou de la production. Pas d'animation, pas de vue de fusion de nappes HD ; le standard reste inchangé. Pas de nouveau thème par défaut.
- Le placement, les collisions, la lisibilité à petite échelle et les contrastes doivent être vérifiés dans PixiJS réel. Les compositions HTML sont des études statiques, pas des preuves du rendu moteur ou de la motivation des joueurs.
- Le prochain chantier graphique doit tester la densité ×2/×4 à taille logique fixe et une vraie couche de matière sur les surfaces ; compléter ensuite les objets manquants (dont fûts radioactifs, matières fécales, caisses de danger explosif, moisissures et infestations indépendantes). Préserver la distinction entre matière, objet et danger déclaré.
