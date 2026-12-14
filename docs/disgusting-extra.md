# Disgusting — objets supplémentaires

Suite de #75/#87 et #89. Huit nouveaux masters originaux issus d'une planche générée pour Zero Emit, isolés, calibrés et nettoyés : matières fécales, fût radioactif, conteneur biologique, caisse de danger explosif, moisissures, asticots, réfrigérateur putréfié, déchets sanitaires. Le master commité est RGBA 640×352, SHA-256 `3f4783ac221607b0d56c33ba023ba48de182312078b43a3fca122114244fcc52`. Aucune image web copiée. Les 8 sprites sont statiques, empreinte logique 40×44 et ancre (20,35). Trois résolutions physiques ×1/×2/×4 ; 24 frames, bordures transparentes, sans dépendance de production.

Les objets sont déclarés dans `SceneCell.objects`, jamais déduits d'une quantité de couche. Le scénario doit explicitement établir les dangers radioactif, biologique et explosif avant de sélectionner les trois props correspondants. Les champs `explicitOnly`, `requiresDeclaredHazard` et `hazardKind` de la métadonnée sont informatifs pour le futur adaptateur ; aucun contrôle de scénario nouveau n'est implémenté dans cette PR. Les pictogrammes dessinés sont stylisés, ne constituent pas une signalétique réglementaire et devront être accompagnés d'un texte exact. Les autres déchets ne sont pas déclarés automatiquement infectieux. Un objet reste présent lorsque sa couche est nettoyée, sauf retrait explicite. Le mode map masque les objets comme auparavant.

```sh
node packages/game/artwork/build-substrates.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-v2.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-materials.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-faces.mjs .zeroemit/disgusting-v2
node packages/game/artwork/build-disgusting-extra.mjs .zeroemit/disgusting-v2
node packages/game/artwork/verify-disgusting-extra.mjs .zeroemit/disgusting-v2 .zeroemit/biomerenderer
```

Le générateur indépendant peut aussi produire les trois packs d'objets seuls sans les atlas précédents. Vérification des images seule : ajouter `--assets-only` à la commande verify. Les packs combinés ×2 et ×4 ajoutent 8 slots aux 516 précédents (524 frames, 5 pages). Aucun changement de BiomeRenderer, simulation, scénario ou maquette. La CI épingle V6.6 à `73d74c3503ef24e923e99a70b2ef8f5a261f561d`, double génération, géométrie des 24 frames et 768 plans du moteur / 384 comparaisons entre densités. La galerie autonome `disgusting-extra-preview.html` compare les trois densités à taille CSS fixe. La lisibilité réelle, les collisions et la performance GPU doivent encore être revues dans le navigateur cible. Pas d'animation ni de fusion.
