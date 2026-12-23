# Revue Socrate par mission

Mise à jour de la première tournée après les retours de bêta du 23 décembre (#68).

La session A a lu les textes français et anglais des 48 niveaux initiaux. Ce tableau présente les décisions après vérification, avec la finale 10.3, la tournée du moulin 5.6 et l’étalonnage 6.7 examinés en plus. Les liens ouvrent le scénario, les relevés, les contrôles et les indices de chaque mission. « Corrigé » désigne le point traité dans la ligne. Les tests de compréhension avec un débutant restent à faire.

**Relecture du 23 décembre à partir de `f6c191d`.** [Actes 1 à 3](lecture-1-3.md) · [Actes 4 à 6](lecture-4-6.md) · [Actes 7 à 10](lecture-7-10.md). Les lignes de 6, 7 et 10 documentent le prototype conservé. Pour la [v1](../../adr/0035-campagne-navigateur.md), la certification de 8.5 ouvre l’épilogue. Les informations données par les équipes après le calcul se lisent dans le récit.

[Enquête et actes](README.md) · [Interface](interface.md) · [Critères de certification](certification.md)

| Mission | Décision | Preuve et portée |
| --- | --- | --- |
| [1.1](../../../levels/act-01-read-the-map/01-a-tile-reading.yaml) | Garder | Les apostrophes impriment le nom de la variable. Une seule réparation rend le message du chauffeur lisible. |
| [1.2](../../../levels/act-01-read-the-map/02-depot-printout.yaml) | Corrigé | La fiche A01 porte ses libellés, les mesures 42 et 8 et une clé de solvants absente. |
| [1.3](../../../levels/act-01-read-the-map/03-oil-truck-route.yaml) | Corrigé | La pompe dessert A01 et B03. A03 reste à 10 et les 15 unités de plastique de A02 ne font pas déplacer le camion. |
| [1.4](../../../levels/act-01-read-the-map/04-riverbank-totals.yaml) | Corrigé | Les bénévoles distinguent le ramassage à la pince, à l’épuisette et le futur passage du tamis. Les sites C et D totalisent 100 unités. |
| [1.5](../../../levels/act-01-read-the-map/05-path-detours.yaml) | Corrigé | Les barrières ferment le sentier sur les chantiers de plus de 20 unités. C01, D02 et D03 sont retenues. |
| [1.6](../../../levels/act-01-read-the-map/06-the-old-notebook.yaml) | Garder | Le carnet porte une autre date. Les deux relevés d’huile expliquent pourquoi la liste diffère. |
| [2.1](../../../levels/act-02-tiles-in-motion/01-one-then-fifty.yaml) | Corrigé | Une liste figée pouvait passer avec huit fichiers. Le second lancement ajoute C07 et exige neuf chemins. Le premier Flux reste lisible. |
| [2.2](../../../levels/act-02-tiles-in-motion/02-the-mission-list.yaml) | Corrigé | Les fiches de la semaine dernière donnaient 16 pour B02, contre 6 hier. Les trois bons à imprimer aujourd’hui sont A01, A03 et B02. |
| [2.3](../../../levels/act-02-tiles-in-motion/03-radio-positions.yaml) | Corrigé | La radio retrouve les deux berges C et D et le point E01 plus loin. |
| [2.4](../../../levels/act-02-tiles-in-motion/04-before-and-after.yaml) | Corrigé | Le tuple contient le numéro puis les deux fichiers triés par nom. B02 reste sans paire. |
| [2.5](../../../levels/act-02-tiles-in-motion/05-merge-crew-reports.yaml) | Corrigé | Seules les trois fiches de A arrivent. Le joueur ajoute `mix` pour recevoir les six messages dans un ordre indifférent. |
| [3.1](../../../levels/act-03-sort-and-assemble/01-skip-clean-tiles.yaml) | Garder | Les quatre fiches au-dessus de dix laissent A02 et B02 sur place. L’effet du filtre est vérifiable. |
| [3.2](../../../levels/act-03-sort-and-assemble/02-the-mission-sheet.yaml) | Corrigé | La fiche et le fichier de chaque ligne doivent circuler ensemble avant `view`. Une seconde tournée change les arrêts et les priorités. |
| [3.3](../../../levels/act-03-sort-and-assemble/03-one-pipe-per-pollutant.yaml) | Surveiller | A01 et B03 suivent la branche huile. La consigne locale de l’atelier ne décrit pas toutes les capacités du séparateur. |
| [3.4](../../../levels/act-03-sort-and-assemble/04-the-land-register.yaml) | Corrigé | Préciser le rendement moindre sur argile et faire reconnaître C07. Son absence de la tournée justifie la jointure. |
| [3.5](../../../levels/act-03-sort-and-assemble/05-one-barrier-per-zone.yaml) | Garder | Deux paires de fiches produisent deux barrages de zone. Une pose par tuile gaspillerait du matériel. |
| [3.6](../../../levels/act-03-sort-and-assemble/06-the-workshop-catalogue.yaml) | Garder | La question de Rachel invalide le premier essai proposé. Comparer les deux agents sur chacun des deux sites donne quatre essais. |
| [3.7](../../../levels/act-03-sort-and-assemble/07-the-plot-report.yaml) | Corrigé | La consigne nomme `toList`. Le nouveau total de 15 sur A03 inclut les 3 unités ajoutées par le laboratoire. |
| [4.1](../../../levels/act-04-the-stations/01-first-treatment.yaml) | Corrigé | Le carnet précise la numérotation des lots. Les 10 et 28 unités restantes expliquent pourquoi l’équipe repart à A02. |
| [4.2](../../../levels/act-04-the-stations/02-metadata-travels.yaml) | Garder | Les deux quantités ne suffisent plus. Les identifiants sont vérifiés et le drone reçoit enfin sa destination. |
| [4.3](../../../levels/act-04-the-stations/03-two-station-slots.yaml) | Corrigé | Les deux places se déduisent du terrain. Le Flux montre l’occupation et le drone part du quai. |
| [4.4](../../../levels/act-04-the-stations/04-separate-residue.yaml) | Corrigé | Les boues représentent 110 et 77 unités. La fiche d’essai donne le contexte des deux fichiers de sortie. |
| [4.5](../../../levels/act-04-the-stations/05-braid-enough.yaml) | Corrigé | Le joueur règle `BRAID`. Le `flatten` fourni livre un jeton par boudin et les relevés des traitements alimentent la console. |
| [4.6](../../../levels/act-04-the-stations/06-share-the-culture.yaml) | Corrigé | La consigne demande de partager une unique culture. L’expression à utiliser reste dans les indices. |
| [4.7](../../../levels/act-04-the-stations/07-inspect-task-work.yaml) | Garder | Même sortie que 4.1. Le fichier mal nommé oblige à examiner le dossier de tâche. |
| [4.8](../../../levels/act-04-the-stations/08-choose-treatment.yaml) | Garder | Trois stratégies rendent le coût discutable. Le niveau accepte plusieurs routes dans les sept crédits. |
| [5.1](../../../levels/act-05-the-treatment-chain/01-close-the-chain.yaml) | Garder | Les deux sorties de boues totalisent 38. Le chemin des résidus importe autant que le résultat numérique. |
| [5.2](../../../levels/act-05-the-treatment-chain/02-gather-the-booms.yaml) | Garder | Une seule tâche de compostage reçoit les trois lots. La règle du jeu transforme 138 en 69. |
| [5.3](../../../levels/act-05-the-treatment-chain/03-sieve-on-demand.yaml) | Garder | Plusieurs lancements avec des paramètres différents empêchent de figer les réponses de la tournée. |
| [5.4](../../../levels/act-05-the-treatment-chain/04-share-the-sieve.yaml) | Corrigé | L’objectif décrit une étiquette sans extension. Le dernier indice conserve la propriété exacte. L’import du module est fourni. |
| [5.5](../../../levels/act-05-the-treatment-chain/05-zero-emit-valley.yaml) | Corrigé | Le compost est une option. Le bilan conserve les trois routes et montre le coût de chacune sous le plafond de 14. |
| [5.6](../../../levels/act-05-the-treatment-chain/06-mill-dispatch.yaml) | Corrigé | Le lot du moulin recommence à A01. Le laboratoire prépare trois ordres. La station renvoie trois reçus, dont un maintien au quai. Les deux photos mènent au centre régional. |
| [6.1](../../../levels/act-06-in-the-field/01-first-real-run.yaml) | Garder | Le joueur voit les trois noms de fichiers du premier lancement réel. Le contenu vient des stations locales. |
| [6.2](../../../levels/act-06-in-the-field/02-name-the-tasks.yaml) | Garder | Le test nf-test confronte les trois noms de tâches à la trace. La critique fondée sur la seule sortie de view est écartée. |
| [6.3](../../../levels/act-06-in-the-field/03-swap-the-end.yaml) | Corrigé | La relance native observée reprend trois tâches de séparation et recalcule les trois traitements finaux. Les sorties seules ne prouvent pas le réemploi du cache. |
| [6.4](../../../levels/act-06-in-the-field/04-a-profile-for-solvents.yaml) | Garder | Sur D01, le choix du profil change les deux mesures. La comparaison explique l’intérêt du filtre à charbon. |
| [6.5](../../../levels/act-06-in-the-field/05-strict-inheritance.yaml) | Garder | E02 et E03 dépassent le seuil de cinq. Le diagnostic de syntaxe se rattache à une tournée tangible. |
| [6.6](../../../levels/act-06-in-the-field/06-pinned-readings.yaml) | Corrigé | Les deux valeurs du lot d’essai de Charles concordent avec la copie hors ligne et la révision Git. La commande facultative est séparée du récit. |
| [6.7](../../../levels/act-06-in-the-field/07-probe-calibration.yaml) | Ajouté | Le lancement depuis l’exercice réussit tandis que nf-test perd la table depuis un autre dossier. Le changement de deux corrections dans une copie modifie bien les deux séries de mesures. |
| [7.1](../../../levels/act-07-sealed-kits/01-sealed-kit.yaml) | Corrigé | Sur F02, la mesure corrigée vaut 20. Le récit compare les anciens résultats 5 et 4. Le joueur peut vérifier 4 dans le fichier produit avec le kit, sans devoir exécuter deux versions. |
| [7.2](../../../levels/act-07-sealed-kits/02-missing-in-the-kit.yaml) | Corrigé | La panne de FINISH et les six tâches après correction ont été observées sous Apptainer. |
| [7.3](../../../levels/act-07-sealed-kits/03-station-certificate.yaml) | Garder | Les 9 unités restantes et les 33 retirées permettent de détecter la panne injectée. |
| [7.4](../../../levels/act-07-sealed-kits/04-zone-certificate.yaml) | Corrigé | Le nouveau titre distingue les fûts de la fiche du dépôt en 1.1. Deux pannes éprouvent le certificat. |
| [7.5](../../../levels/act-07-sealed-kits/05-outdated-certificate.yaml) | Garder | La mise à jour aveugle échoue. Le certificat vérifie le traitement du jour, puis le récit pose la question de la nuit. |
| [8.1](../../../levels/act-08-regional-centre/01-beach-readings.yaml) | Remplacé | Les six plages portent la même mesure de plastique. La colonne `forever` révèle la hausse de 2 à 14 en remontant la rivière. |
| [8.2](../../../levels/act-08-regional-centre/02-fork-survey.yaml) | Remplacé | Le carnet commence par L01 et les analyses par L05. Avec `join`, les identifiants rapprochent les lignes et orientent Rachel vers le bras ouest. |
| [8.3](../../../levels/act-08-regional-centre/03-willow-sample.yaml) | Remplacé | Au saule, le tamis réduit le plastique de 90 à 9 unités. Le bon fichier montre aussi que les 31 unités de polluants éternels restent. |
| [8.4](../../../levels/act-08-regional-centre/04-drone-transect.yaml) | Remplacé | La botte jaune rappelle le prologue. N04 égale son ancien maximum. Seuls N05 et N06 dépassent le leur. |
| [8.5](../../../levels/act-08-regional-centre/05-bridge-evidence.yaml) | Remplacé | Les deux fichiers donnent 36 paires avec `combine`. Avec `join`, chaque flacon retrouve sa mesure. Trois flacons par côté, de 47 à 48 en amont et de 31 à 32 en aval. |
| [10.1](../../../levels/act-10-the-source/01-trace-the-source.yaml) | Corrigé | Après trois jours secs, les Roches passent de 2 à 38. Le test de sens amont-aval et la panne du tamis rendent l’enquête vérifiable. |
| [10.3](../../../levels/act-10-the-source/03-zero-emit.yaml) | Corrigé | Le joint qui suinte à sec et le trop-plein sous la pluie sont traités. Le relevé du drone passe à 2. Le reçu justifie 24 unités dans les filtres et 36 sous surveillance. |
