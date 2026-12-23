# Les stratégies de dépollution et l’enquête au pont

La campagne compare trois programmes par défi en 4.8 et en 5.5. Le 23 décembre 2026, la révision `25f3c13` a également servi à vérifier le budget du prototype depuis archivé. Les coûts sont ceux du jeu. Les durées sont simulées. Les points de certification restent indépendants de ces mesures.

## 4.8 · Sept crédits pour trois sites

| Traitement de l’huile | Masse retirée sur 310 | Dépollution | Durée | Crédits | Résidus |
| --- | ---: | ---: | ---: | ---: | ---: |
| Digesteur | 241 | 77,7 % | 1 s | 5 | 79 |
| Séparateur | 233 | 75,2 % | 1 s | 7 | 143 |
| Boudin | 229 | 73,9 % | 2 s | 7 | 139 |

Les trois programmes respectent le seuil de 40 par polluant et le plafond de sept crédits. Le marais améliore le rendement du digesteur. Sur cette carte il gagne sur le coût, la dépollution et les résidus, tout en égalant la durée du séparateur. Le boudin impose de tresser avant la pose. Les variantes d’un classement demandent une vérification séparée.

## 5.5 · Six sites, aucun résidu abandonné

| Filière | Masse retirée sur 450 | Dépollution | Durée | Crédits | Résidus | Compost |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Digesteur | 325 | 72,2 % | 2 s | 6 | 0 | 0 |
| Mixte | 325 | 72,2 % | 3 s | 12 | 0 | 54 |
| Boudins | 319 | 70,9 % | 3 s | 14 | 0 | 69 |

La filière mixte récupère 54 unités de compost en conservant la dépollution du digesteur. Pour en récupérer 15 de plus, la tournée aux boudins dépense deux crédits de plus et retire six unités de pollution de moins. Les 138 unités de boudins imbibés donnent un seul lot de 69. Le compost reste un stock. Il ne rapporte aucun point supplémentaire.

Les six sites doivent respecter la limite de 40 par polluant. Le programme à 15 crédits échoue même sans résidu. Le programme initial à 12 crédits échoue avec 156 unités de résidus. Oublier de réunir les fichiers du lot laisse des résidus, même si les 14 crédits ont été dépensés.

## 8.5 · Six flacons, six analyses

Dans l’[enquête actuelle](../../adr/0036-enquete-du-pont.md), associer chaque flacon à chaque résultat crée 36 paires. Une jointure sur le numéro de flacon et un regroupement par côté ramènent le total à trois mesures par côté du pont. Les valeurs d’amont vont de 47 à 48 et celles d’aval de 31 à 32. La relecture de l’épilogue conserve les 37 certifications et tous les meilleurs scores.

## Archive technique · Ancien défi des profils

Ces résultats restent vérifiés par les tests du moteur. Le joueur ne règle plus de profil.


| Profil | Cœurs par tâche | Pic de tâches | Durée | Secondes-cœur | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| solo | 1 | 1 | 6 s | 6 | Délai dépassé |
| duo | 2 | 3 | 2 s | 12 | Budget dépassé |
| relay | 1 | 3 | 2 s | 6 | Certifié |

Six tâches de 1 s à un cœur coûtent six secondes-cœur. La durée du lot dépend de leur chevauchement. Chaque tentative échouée compte pour ses cœurs réservés multipliés par sa durée. Le test de comptabilité additionne 1 s à un cœur, un échec de 0,5 s à deux cœurs et une reprise de 1 s à trois cœurs. Il accepte 5 000 ms-cœur et refuse 4 999.

Avec 4 Go par tâche sur 12 Go, le pic observé est de trois. Une file réglée à quatre places permettrait néanmoins une quatrième tâche si la mémoire le permettait. Le jeu exige donc un plafond explicite de 1 à 3. Une valeur de zéro laisse la file sans plafond.

## Reproduire les contrôles

Après la [construction du jeu et la préparation de Chrome](../../recette-v1.md), depuis la racine du dépôt avec les variables de recette définies, lancer les commandes suivantes.

```sh
pnpm exec vitest run packages/levels/src/queue-window.test.ts packages/game/src/lib/{checks,queue,zero-emit,competition}.test.ts
node packages/game/browser/comparison.mjs
node packages/game/browser/files.mjs
node packages/game/browser/offline-course.mjs
RC_ENTER_REFERENCES=1 node packages/game/browser/offline-course.mjs
```

Les tests du moteur rejouent les routes sur vingt graines. Pour 4.8 et 5.5, la durée de comparaison utilise un second calcul à graine fixe sur quatre cœurs. Les essais Chrome comparent les chiffres des tableaux au résultat de chaque route saisie. Les deux parcours hors ligne exportent la progression avant et après relecture de la fin, puis la réimportent dans un profil vierge.
