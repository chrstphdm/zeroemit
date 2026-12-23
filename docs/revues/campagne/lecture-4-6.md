# Du quai au pont · Lecture des actes 4 à 6

**Question de la revue Socrate.** Si le joueur ferme la console, quel fichier lui permet encore de vérifier la décision de Rachel ?

Dernier passage le 23 décembre 2026 à partir de `f6c191d`. Pour chacune des 21 missions, comparaison en français et en anglais du récit, de l’objectif, des trois indices et du débrief avec les entrées, le départ, les contrôles et la solution. Les noms de sites s’interprètent dans leur lot. Les traitements et déplacements sont simulés, y compris quand Nextflow exécute réellement les commandes locales.

## Acte 4 · Dernier passage jusqu’à 4.8

| Mission | Vérification FR et EN | Décision |
| --- | --- | --- |
| 4.1 | La tablette fournit deux relevés. Deux tâches du tamis écrivent chacune un `treated.json`. Le sable garde 10 unités de plastique et l’argile 28. | Garder le contraste avec les 100 unités avant traitement. |
| 4.2 | Le numéro accompagne le chemin. A01 conserve aussi 8 unités d’huile, qui ne comptent pas dans les 10 de plastique. | Préciser le polluant et la raison du départ du drone pour A02 au-dessus de 15. |
| 4.3 | Quatre tâches terminées, deux places simultanées. A03 et A04 restent sous 15 avec 5 et 14. | Garder la distinction entre capacité et quantité à traiter. |
| 4.4 | Les deux sorties nommées séparent l’huile restante, 20 et 44, des boues, 110 et 77. | Conserver les 187 unités reprises en 5.1. |
| 4.5 | Le workflow lit le catalogue `agents.csv` de l’atelier. `BRAID` produit le fichier `booms.json` dont les identifiants alimentent `ABSORB`. | Distinguer le fichier de la liste lue. `flatten` est déjà présent. Deux numéros pour trois équipes expliquent l’arrêt. |
| 4.6 | Le catalogue de la serre fournit le code à `CULTIVATE`. Les trois tâches ont besoin du même identifiant lu dans `culture.json`. | Expliquer la différence avec les boudins consommables. Seule A03 atteint 15. |
| 4.7 | La commande en échec cherche A01 dans le dossier préparé avec A02. Les 10 et 28 reprennent le lot de 4.1. | Garder l’enquête dans `.command.sh` et `.command.err`. |
| 4.8 | Un passage par site, 40 au maximum par polluant et 7 crédits. Le joueur ne fait pas deux traitements sur A03. | Attribuer les deux mesures de polluants éternels, 10 et 7, aux essais consignés par Rachel. |

## Acte 5 · Dernier passage jusqu’à 5.6

| Mission | Vérification FR et EN | Décision |
| --- | --- | --- |
| 5.1 | Chaque digesteur doit lire le bordereau `sludge.json` du séparateur. Les deux fichiers `residual.json` donnent 22 et 16. | Garder les liens vérifiés entre tâches et le bilan de 38. |
| 5.2 | Le workflow lit les deux codes dans `agents.csv`. Les trois bordereaux de 60, 48 et 30 sont réunis et renommés dans une tâche de compostage. | Préciser que la dernière ligne est le rendement du jeu, 69 dans `compost.json`, pour un total livré de 138. |
| 5.3 | Avec deux passages au-dessus de 40, A01 à 40 reste sur place. A02 et A03 sont servis avant A04 dans l’ordre fourni. | Garder le contrôle de quatre lancements, dont les valeurs par défaut. |
| 5.4 | `prepare` forme les paires pour B01 et B02. `SIEVE` rend 9 et 6 avec les étiquettes. | Distinguer le module fourni `modules/sieve.nf`, son processus et le workflow nommé. |
| 5.5 | Les six sites restent soumis au plafond de 40 et aux 14 crédits. Le compost est facultatif. | Rappeler où lire les codes du catalogue si le joueur reprend la filière de 5.2. |
| 5.6 | Le drone exporte un `sample.csv` par site. Le laboratoire ajoute la décision dans `order.csv`. La station écrit trois fichiers nommés `receipt.csv`, que le workflow lit avec `splitCsv`. | Situer la reprise de la numérotation à A01 au moulin. A03 à 10 reçoit aussi un reçu, avec `hold`. Deux trajets pour trois reçus. |

## Acte 6 · Dernier passage jusqu’à 6.7

| Mission | Vérification FR et EN | Décision |
| --- | --- | --- |
| 6.1 | La tablette fournit C01 à C03. Le programme local du séparateur écrit deux sorties par tâche et la console montre les trois noms des relevés traités. | Garder la demande sur les boues, absentes de cet affichage. |
| 6.2 | La trace vérifie les noms de tâches. `C03.sludge.json` contient 21 unités. | Orienter le joueur vers le journal de Nextflow pour retrouver le dossier de C03. |
| 6.3 | `nextflow log last -f name,status` après reprise montre trois tâches `SEPARATE` en cache et trois `FINISH` recalculées. Les boues restantes valent 7, 2 et 1. | Séparer l’observation du cache de la validation par `watch`. Distinguer boues restantes et fichier d’émissions. |
| 6.4 | Le profil remplace le séparateur par le filtre à charbon. D01 passe de 16 et 8 à 10 et 6 pour les solvants et polluants éternels. | Garder les deux mesures distinctes de la photo de mousse. |
| 6.5 | Le seuil de 5 porte sur la somme. E01 à 3 attend, E02 à 30 et E03 à 14 passent. | Relier la limite aux deux places et expliquer l’origine du script antérieur à la syntaxe stricte. |
| 6.6 | La référence de Charles fixe 42 et 18 dans le script. Le joueur lit les JSON de la tablette. Seule A01 dépasse 20 et il reste 9. | Identifier le lot d’essai, distinct de la première tournée. Mettre la copie locale en premier et distinguer l’exercice Git facultatif des sorties contrôlées. |
| 6.7 | Rachel réunit les deux sondes dans les TSV bruts. `DRONE` utilise la table fournie `assets/calibration.tsv` pour écrire `F01.corrected.tsv` avec 36 et 33. `LAB` lit ce fichier et la même table pour obtenir 36 et 36. | Distinguer ressource fournie, intermédiaire généré et cache Git. Les trois paires concordent à 36, 20 et 15 avant le passage au kit. |

## Portée de cette lecture

Le lecteur du pack valide les YAML. Les 21 missions gardent les mêmes données, programmes, tests et contrôles après exclusion des champs de texte. Les 14 README de l’acte 6 ont été générés en français et anglais. Essais ciblés avec Nextflow 26.10.7 pour le journal de 6.2, la reprise de 6.3, la copie locale et le commit `51e0f027` de 6.6, puis les TSV et les sorties de 6.7. La commande Git seule a ajouté le projet à la liste de Nextflow dans un cache temporaire.

La compréhension des indices par un débutant et le rendu dans le navigateur demandent des vérifications séparées.
