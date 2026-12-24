# Un premier parcours de la vallée

[Révision de développement 15a76ad](https://github.com/chrstphdm/zeroemit/tree/15a76ad0a3eae48c3b675d887b207fc22782be1d) · 24 décembre 2026 · [Suivi #220](https://github.com/chrstphdm/zeroemit/issues/220) · [Fiche pour la séance avec un débutant](../../partie-observee-v1.md)

**Le joueur sait généralement pourquoi il doit intervenir. L’occasion de décider lui-même comment relier les données se présente surtout au milieu du jeu.** Les trois premiers actes lui demandent de construire des groupes, des paires et des jointures. Au moulin et au pont, le programme de départ a déjà pris une partie de ces décisions pour lui.

Le meilleur fil conducteur est le numéro d’un relevé. Le chauffeur en a besoin pour partir, le drone pour retrouver la bonne berge et le laboratoire pour raccrocher un résultat au bon flacon. Garder ces moments. Ils permettent de demander au joueur ce qu’il perdrait en supprimant ce numéro.

## Ce qui a été examiné

Cinq agents ont travaillé dans des sessions neuves, sans historique de la discussion, corrigés, anciens rapports ni accès aux conclusions des autres. Deux ont confronté les demandes au code fourni et aux panneaux de vérification. Les trois autres ont étudié respectivement le récit, la construction autonome et la navigation. Les supports français réunissaient, selon le rôle, le prologue, les écrans d’acte, les textes des missions, le code de départ, des données de l’exercice, les panneaux relevés dans Chrome, des captures et les indices séparés. Le lecteur de la navigation avait uniquement neuf captures successives.

Le premier lecteur a classé **33 demandes claires et 4 fragiles** avant de consulter les indices des quatre passages concernés. Son critère était de savoir quoi tenter en premier. Le second lecteur a relevé aussi des écarts entre la phrase et la vérification, même quand l’action était facile à deviner. Ces appréciations ne mesurent ni un taux de réussite ni le temps nécessaire. Aucun joueur humain n’a participé à cette revue. Les constats d’exécution ci-dessous viennent de contrôles distincts effectués après la préparation des supports.

## Dans quel ordre intervenir

| Rang | Problème à résoudre | Intervention proposée | Ce qu’on voudrait voir pendant une partie |
| --- | --- | --- | --- |
| 1 | Le joueur peut finir l’histoire après seulement cinq missions. | Conserver l’accès libre aux actes. Si des missions restent ouvertes après le pont, annoncer « Enquête terminée » et proposer de poursuivre au premier niveau manquant. Réserver « Campagne terminée » aux 37 missions accomplies. | Le joueur peut dire ce qu’il a terminé et retrouver la suite sans perdre son score. |
| 2 | Les deux premières manipulations d’un tuple ne demandent pas le même geste. | En 2.4, observer la paire brute. En 3.2, montrer gratuitement la forme intermédiaire et distinguer la mise en forme finale. En 3.4, faire comparer les clés avant la jointure. | Le joueur dessine un jeton et montre ce qui change entre les deux opérateurs, avant tout indice. |
| 3 | Certaines consignes et les contrôles ne mettent pas en avant la même contrainte. | Aligner d’abord la capacité de 4.3, le plafond de 4.8, les déchets de 5.5 et le vocabulaire amont/aval de 8.5. | Le joueur explique un échec avec une place au tamis et une réussite à cinq crédits. |
| 4 | La fin donne moins de travail de construction que le milieu. | Après les premiers exemples, retirer progressivement une connexion en 5.6, une mise en forme de clé en 8.2, puis le couple à regrouper en 8.5. Conserver les entrées, les calculs statistiques fournis et les critères visibles. | Le joueur peut prévoir le nombre de tâches et montrer pourquoi on passe du numéro du flacon au côté du pont. |
| 5 | Le dernier trajet jusqu’à l’usine demande une information absente des prélèvements. | Situer les Roches en amont de N06 sur la carte ou dans une réplique avant le dénouement. Distinguer le résultat du joueur de la découverte de Rachel sur place. | Le joueur sait désigner la zone à inspecter et expliquer comment la fuite a été confirmée. |

Ces changements sont proposés pour une prochaine itération. Aucun changement de règles, de verrouillage ou de syntaxe n’a été appliqué.

## Formulations à essayer avant de modifier les exercices

- **1.5, briefing.** « Pose une fiche par site sur la table. Sur chaque pile, écris la lettre de la zone. Quelle donnée de la fiche donne cette lettre à `groupBy` ? »
- **2.4, briefing.** « Regarde d’abord une paire dans le Flux. Lequel des deux noms vient en tête ? Et quelle mesure Rachel veut-elle lire en premier ? »
- **3.2, briefing.** « Pour A01, le jeton qui part de `map` contient deux choses dans cet ordre, la fiche `meta` (numéro, zone, priorité), puis le chemin du fichier. Imagine une paire `[fiche, chemin]`. Dans `view`, récupère ces deux éléments pour imprimer la ligne attendue. »
- **3.4, briefing.** « Juste avant la jonction, regarde ce qui vient en premier dans chaque jeton. Des deux côtés, est-ce bien le numéro de tuile ? »
- **4.8, consigne.** « Remplace l’incinération. Choisis un traitement par site. Garde au plus 40 unités par polluant et dépense au maximum 7 crédits. »
- **5.5, consigne.** « Change le traitement de l’huile pour ne laisser aucun résidu. Un passage par site, 40 unités maximum par polluant et 14 crédits maximum en tout. »
- **8.5, vérification.** « Regroupe les mesures par côté du pont. Le nombre de flacons peut être différent en amont et en aval. »

## Ce que les essais ont permis de départager

**Parcours libre.** Dans Chrome, sur un profil neuf au format 1 366 × 830, la première mission de chacun des six actes jouables est ouverte. Dans un même acte, la suivante est verrouillée. Depuis 1.1, sélectionner 8 dans la barre latérale, puis terminer 8.1 à 8.5 avec l’aide à zéro point. La carte montre les cinq premiers actes à zéro. L’épilogue s’ouvre et le jeu annonce « Fin de la campagne. Tu peux rejouer les missions depuis la carte. » Le retour manuel à l’acte 1 montre 0/6. Les cinq missions de l’acte 8 ont bien été reconnues. Le texte de fin ne rend pas compte des 32 autres. Voir [navigation et fin de campagne](../../../packages/game/src/App.svelte).

**Vérifications ciblées.** Onze niveaux ont été rejoués dans le simulateur du jeu avec les données fournies et la graine 1. Les observations suivantes portent sur ces essais. Une sortie volontairement intermédiaire peut être utile même quand elle ne valide pas le niveau.

| Mission | Essai et résultat | Conséquence pour la consigne |
| --- | --- | --- |
| 2.4 | La paire brute de A02 contient le fichier après, puis le fichier avant. | Le premier fichier de la liste n’est pas le premier dans le temps. Faire regarder les noms avant de demander l’ordre chronologique. |
| 3.2 | Un affichage direct des colonnes donne les quatre lignes exactes. Seul le contrôle de construction du tuple échoue. | Montrer les deux objets qui circulent et la ligne qui s’imprime. Garder le contrôle de la paire. |
| 3.4 | Une jointure directe entre les deux canaux de départ termine sans erreur et sans ligne. | La première valeur d’un côté est une fiche entière, de l’autre un numéro. Faire comparer ces deux valeurs. |
| 4.3 | Avec une limite de 1, 2 ou 4, les quatre fichiers sont produits. Seul le réglage 2 est accepté. Le panneau dit « au plus 2 tâches actives ». | Afficher « Règle la limite à 2 tâches simultanées et termine les 4 traitements ». Le [contrôle](../../../packages/levels/src/task-concurrency.ts) vérifie la limite configurée et le respect du plafond. |
| 4.5 et 4.6 | Les départs desservent deux sites puis un seul. Les deux corrections en desservent trois. | Faire prédire le sort d’un quatrième site avec trois boudins ou avec une référence partagée. |
| 4.8 | Les trois numéros s’affichent pour 45 crédits comme pour 5. Seule la deuxième stratégie passe. | Le but est de changer de filière. Sept est un plafond. La liste de sites affichée ne suffit pas pour décider. |
| 5.2 | Les mêmes trois bordereaux s’affichent dans les deux cas. Le compost passe de 30 à 69. | Demander combien de fichiers ont effectivement atteint la tâche de compostage. |
| 5.5 | La tournée de départ coûte 12 crédits et échoue. La voie du digesteur passe à 6 crédits. | Le problème initial est le résidu. Préserver le choix entre crédits disponibles et compost. |
| 5.6 | Changer seulement l’argument de la station mobile valide les trois reçus, dont un arrêt en attente à 10. | L’exercice vérifie aujourd’hui un diagnostic de branchement. Pour tester la construction, laisser deux appels à relier. |
| 8.5 | Le départ produit 18 mesures par côté. Changer la jonction et les paramètres de la transformation donne trois par côté, avec 31–32 en aval et 47–48 en amont. | Le regroupement est déjà écrit. Faire justifier les deux clés successives plutôt que la seule correction du nombre de paramètres. |

**Mesure de l’effort d’écriture.** Pour chacune des 19 missions des actes 4, 5 et 8, comparer les lignes non vides et sans retrait de début et de fin de `main.nf` entre départ et référence. Dans 14 cas, une substitution d’une ligne suffit pour rejoindre la référence. Cela concerne 4.1 à 4.7, 5.1, 5.2, 5.4, 5.6, 8.1, 8.2 et 8.4. Un diagnostic peut pourtant être exigeant. Par exemple, retrouver un fichier fautif en 4.7 entraîne une compétence utile. Le risque vient de l’accumulation et du peu d’occasions ultérieures de construire un flux. En sens inverse, la voie courte de 5.5 montre qu’un long corrigé ne garantit pas une longue résolution.

## Les 37 missions, dans l’ordre du jeu

Chaque ligne relie la fin de la mission précédente au premier geste de la suivante. La première part du prologue. Les intitulés renvoient aux fichiers de la révision examinée.

### Acte 1

| Mission | Pourquoi maintenant ? | Ce que le joueur peut déduire ou ce qui l’aiderait |
| --- | --- | --- |
| [1.1 · La fiche du dépôt](../../../levels/act-01-read-the-map/01-a-tile-reading.yaml) | Le chauffeur lit des symboles au lieu des trois valeurs de la fiche du dépôt. | Corriger l’affichage donne un premier résultat immédiatement vérifiable. Garder la voix du chauffeur. |
| [1.2 · Au dos de la fiche](../../../levels/act-01-read-the-map/02-depot-printout.yaml) | Le 8 au crayon conduit à ouvrir la fiche et ses mesures. | La ligne de la tuile sert de modèle. La distinction entre une absence et un zéro prépare 3.3. |
| [1.3 · La tournée du camion](../../../levels/act-01-read-the-map/03-oil-truck-route.yaml) | La pompe et l’unique camion motivent le choix des arrêts. | La fiche sans huile et celle à 10 font comprendre le seuil strict. Demander ce que le chauffeur fait dans les deux cas. |
| [1.4 · Ce qui reste sur les berges](../../../levels/act-01-read-the-map/04-riverbank-totals.yaml) | Le camion passe son chemin à A02, les bénévoles prennent le relais. | En passant aux rives C et D, la question devient le total par site. Le calcul à compléter est bien isolé. |
| [1.5 · Le sentier des berges](../../../levels/act-01-read-the-map/05-path-detours.yaml) | Le total du site détermine désormais la fermeture du sentier. | Première composition difficile. La boucle de lecture des groupes est donnée, le geste pour les former reste à trouver. Faire ranger C01, D02 et D03 en deux piles avant d’écrire le regroupement. |
| [1.6 · Une note au crayon](../../../levels/act-01-read-the-map/06-the-old-notebook.yaml) | La recherche du plan des déviations fait ressortir un ancien carnet. | Le vieux script donne une raison de reprendre la boucle et le test. Corriger une erreur à la fois protège de la surcharge. |

### Acte 2

| Mission | Pourquoi maintenant ? | Ce que le joueur peut déduire ou ce qui l’aiderait |
| --- | --- | --- |
| [2.1 · Le courrier du matin](../../../levels/act-02-tiles-in-motion/01-one-then-fifty.yaml) | La note sur la mousse ne précise aucun lieu. Rachel exige les numéros sur les photos. | Un fichier par arrêt donne un sens aux jetons. L’arrivée ultérieure de C07 montre à quoi sert un motif de recherche. |
| [2.2 · Trois arrêts](../../../levels/act-02-tiles-in-motion/02-the-mission-list.yaml) | Après les fichiers reçus, Rachel détache trois bons de visite. | Le passage d’une liste à un numéro par jeton est clair. Dire que les trois arrêts sont la sélection du jour aide à comprendre pourquoi on quitte les huit relevés. |
| [2.3 · À la radio](../../../levels/act-02-tiles-in-motion/03-radio-positions.yaml) | Rachel vérifie B02 et demande où est passée l’autre équipe. | Le format radio explique la transformation déjà entrevue en 2.2. Le numéro inattendu E01 donne un résultat utile. |
| [2.4 · Au retour des équipes](../../../levels/act-02-tiles-in-motion/04-before-and-after.yaml) | La radio situe les équipes. Rachel retourne aux archives pour comparer avant et après. | Laisser examiner une paire brute. Le tuple contient une liste et son ordre peut surprendre. Le fichier manquant de B02 explique l’absence de la paire. |
| [2.5 · La rive manquante](../../../levels/act-02-tiles-in-motion/05-merge-crew-reports.yaml) | Un site était absent des archives. Cette fois, les trois fiches de B existent déjà. | Le canal non raccordé explique la différence. Conserver l’essai sur une autre graine et le contrôle des six numéros. |

### Acte 3

| Mission | Pourquoi maintenant ? | Ce que le joueur peut déduire ou ce qui l’aiderait |
| --- | --- | --- |
| [3.1 · Avant le départ](../../../levels/act-03-sort-and-assemble/01-skip-clean-tiles.yaml) | Après réception des deux séries, il faut décider où retourner. | Les dix unités concernent ici le total du site. Faire comparer un site sans huile avec la tournée du camion de 1.3. |
| [3.2 · Un arrêt de trop](../../../levels/act-03-sort-and-assemble/02-the-mission-sheet.yaml) | Les quatre arrêts deviennent cinq impressions à cause de l’en-tête. | Premier tuple construit à la main. Montrer gratuitement la forme fiche puis chemin. Demander aussi d’adapter l’impression au modèle. |
| [3.3 · Les fiches manquantes](../../../levels/act-03-sort-and-assemble/03-one-pipe-per-pollutant.yaml) | Après les visites prioritaires, les spécialistes ont besoin de leurs propres listes. | Dire que priorité et métier répondent à deux questions différentes. B01 est prioritaire et va à l’atelier. L’absence de clé reprend 1.2. |
| [3.4 · Au cadastre](../../../levels/act-03-sort-and-assemble/04-the-land-register.yaml) | Les équipes demandent sur quel sol elles vont travailler. | Les CSV ont un numéro commun, les jetons ne commencent pas par la même valeur. Déplacer la question du premier indice vers le briefing. |
| [3.5 · Les piquets du verger](../../../levels/act-03-sort-and-assemble/05-one-barrier-per-zone.yaml) | Les quatre arrêts nécessitent une barrière par zone. | Le comptage avant et après dans le Flux montre pourquoi il faut changer de clé. Garder la question sur les paquets. |
| [3.6 · Le bon d’essai](../../../levels/act-03-sort-and-assemble/06-the-workshop-catalogue.yaml) | Le retour des piquets au magasin amène au catalogue des traitements. | Deux agents sur deux sites rendent les quatre essais prévisibles. Faire expliquer la différence avec la correspondance par numéro de 3.4. |
| [3.7 · Le chiffre sur la photo](../../../levels/act-03-sort-and-assemble/07-the-plot-report.yaml) | Le labo complète la fiche de la photo pendant que les essais se préparent. | Le passage de 12 à 15 motive le recalcul. Les paires intactes permettent de retrouver à quel site appartient le nombre. |

### Acte 4

| Mission | Pourquoi maintenant ? | Ce que le joueur peut déduire ou ce qui l’aiderait |
| --- | --- | --- |
| [4.1 · Les éclats roses](../../../levels/act-04-the-stations/01-first-treatment.yaml) | Au quai, le tamis peut enfin retirer les éclats que les bénévoles n’atteignent pas. | Bon premier appel de processus. Les deux fichiers obtenus conduisent naturellement à la question de leur identité. |
| [4.2 · Destination inconnue](../../../levels/act-04-the-stations/02-metadata-travels.yaml) | Deux résultats anonymes et une seule batterie imposent de retrouver la berge. | La fiche associée au chemin en 3.2 a enfin un effet visible. Le drone part pour A02. |
| [4.3 · La file sur le quai](../../../levels/act-04-the-stations/03-two-station-slots.yaml) | Le drone remonte la rivière et quatre relevés arrivent pour deux places. | La capacité est compréhensible. Corriger le libellé de la vérification pour qu’il indique le réglage exigé. |
| [4.4 · Deux fûts à peser](../../../levels/act-04-the-stations/04-separate-residue.yaml) | Le séparateur oblige à distinguer le sol traité des boues. | La double pesée rend les sorties nommées utiles. Le registre de 187 unités prépare 5.1. |
| [4.5 · La tournée des coiffeurs](../../../levels/act-04-the-stations/05-braid-enough.yaml) | L’huile restante relance les essais du magasin. | Signaler le nouveau lot de trois sites après les deux berges du séparateur. Faire compter les numéros consommés. |
| [4.6 · Le second essai](../../../levels/act-04-the-stations/06-share-the-culture.yaml) | Les mêmes trois relevés servent à comparer les bactéries et les boudins. | Le contraste entre consommation et partage est solide. Faire prédire le quatrième résultat avant de lancer. |
| [4.7 · La fiche de la rive est](../../../levels/act-04-the-stations/07-inspect-task-work.yaml) | Un appel du local technique ramène aux 28 unités perdues de la rive est. | Le joueur connaît le résultat recherché et peut comparer les dossiers. Conserver cette enquête courte. |
| [4.8 · Sept crédits pour trois sites](../../../levels/act-04-the-stations/08-choose-treatment.yaml) | Après une panne isolée, Rachel demande un choix de traitements pour trois sites. | Le budget constitue une vraie décision. Nommer la stratégie à remplacer et le plafond. Faire comparer son bilan à celui d’une autre filière. |

### Acte 5

| Mission | Pourquoi maintenant ? | Ce que le joueur peut déduire ou ce qui l’aiderait |
| --- | --- | --- |
| [5.1 · Les déchets d'une station nourrissent la suivante](../../../levels/act-05-the-treatment-chain/01-close-the-chain.yaml) | Les fûts de 4.4 encombrent toujours le dépôt, quelle que soit la stratégie de 4.8. | Le registre de 187 unités rend la continuité précise. Le joueur doit transmettre le bon bordereau pour descendre à 38. |
| [5.2 · Une seule livraison au dépôt](../../../levels/act-05-the-treatment-chain/02-gather-the-booms.yaml) | Après les fûts, il reste les trois boudins chargés en 4.5. | Les 138 unités servent à vérifier le chargement. Faire compter les entrées reçues ensemble par la tâche, puis le compost. |
| [5.3 · Deux passages pour trois tuiles](../../../levels/act-05-the-treatment-chain/03-sieve-on-demand.yaml) | Une fois le dépôt dégagé, Rachel veut modifier la tournée du matin. | Le lancement à 40 et 2 explique pourquoi les valeurs par défaut 60 et 1 doivent rester. Faire prédire quel site attendra. |
| [5.4 · Le tamis voyage](../../../levels/act-05-the-treatment-chain/04-share-the-sieve.yaml) | Le prêt du tamis à une autre vallée motive la réutilisation du module. | Le joueur répare une étiquette dans un workflow fourni. Demander où la paire entre dans le module pour vérifier sa lecture. |
| [5.5 · Zéro émission](../../../levels/act-05-the-treatment-chain/05-zero-emit-valley.yaml) | Les traitements doivent cette fois laisser le quai vide. | Préciser que le tamis est revenu du prêt. Mettre les boues au premier plan. Respecter les deux objectifs possibles de Rachel. |
| [5.6 · La tournée du moulin](../../../levels/act-05-the-treatment-chain/06-mill-dispatch.yaml) | La mousse fait revenir au moulin, mais l’ordre de traitement porte sur le plastique. | Dire pourquoi cette tournée continue pendant l’enquête. Préserver les trois reçus pour deux déplacements et laisser au joueur les deux derniers branchements. |

### Acte 8

| Mission | Pourquoi maintenant ? | Ce que le joueur peut déduire ou ce qui l’aiderait |
| --- | --- | --- |
| [8.1 · Six plages sur la carte](../../../levels/act-08-regional-centre/01-beach-readings.yaml) | L’appel au centre régional mène aux mesures d’eau des six plages. | La reprise simple est utile. Signaler le passage direct depuis le moulin. Les actes 6 et 7 sont indiqués en chantier au survol, absents de la carte. |
| [8.2 · Au confluent](../../../levels/act-08-regional-centre/02-fork-survey.yaml) | Au confluent, il faut choisir un bras avec une seule barque. | Les analyses désordonnées donnent une raison de joindre. Faire reconstruire une clé offre une répétition avant le pont. |
| [8.3 · Sous le saule](../../../levels/act-08-regional-centre/03-willow-sample.yaml) | Le bras ouest mène au saule, au-delà des 24 unités de L03. | La sortie du tamis montre ce qu’il sait retirer et ce qui reste. Les branches basses justifient le relais du drone. |
| [8.4 · Une botte dans le panier](../../../levels/act-08-regional-centre/04-drone-transect.yaml) | Le drone prend le relais de la barque et retrouve la botte de l’enfance. | L’égalité à N04 réactive le seuil strict. Situer le pont entre N04 et N05 aide à passer du filtre au prélèvement. |
| [8.5 · Les deux côtés du pont](../../../levels/act-08-regional-centre/05-bridge-evidence.yaml) | Le saut de mesure au pont donne une raison de comparer ses deux côtés. | Remplacer « chaque rive » par « en amont et en aval ». Faire reconstruire la clé de groupe. Les flacons orientent la recherche en amont. L’inspection de Rachel identifie la fuite. |

## À vérifier avec une personne qui débute

Au premier essai, laisser le joueur expliquer son intention avant de proposer un indice. En 3.2, lui faire montrer ce qui circule juste avant l’affichage. En 5.6, lui demander ce que le labo apporte au trajet. Au pont, lui faire suivre un flacon et situer la prochaine zone à inspecter. Noter séparément les prédictions spontanées, les essais, les indices et les solutions à zéro point dans la [fiche locale](../../partie-observee-v1.md). Les étapes 12 et 13 restent ouvertes.
