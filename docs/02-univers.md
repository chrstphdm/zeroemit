# 02 — L'univers

> Décidé : ADR 0006 (univers) et ADR 0007 (nom).

## En une phrase

La carte est polluée ; le joueur écrit des pipelines qui la dépolluent, et chaque concept Nextflow arrive pour résoudre un problème qu'il vient de rencontrer sur la carte.

## Le monde

Le joueur revient dans la vallée où il a grandi. Enfant, il faisait des courses de bateaux en liège avec Rachel, du méandre jusqu’au pont. Aujourd’hui, il retrouve du plastique et de l’huile là où les alevins se cachaient. L’usine a fermé. Son ancien gardien a consigné les vidanges nocturnes qui permettaient aux propriétaires d’économiser les frais de traitement. Les déchets se sont accumulés au fil des années. Les crues en déplacent encore vers l’aval. Rien ne relie à ce stade la mousse blanche à ces rejets.

Rachel coordonne les bénévoles et les techniciens de l’association. Sur une photo des essais, le tamis tourne. Aujourd’hui, les bénévoles ramassent le plastique à la main. Le logiciel de l’association utilise Nextflow pour exécuter des scripts. Le script de réception lit toujours la même fiche. Celui du drone de nettoyage est inachevé.

Le joueur développe des logiciels et découvre Nextflow. Il reste pour aider son amie et retrouver la rivière de leur enfance. Au PC du local, il commence par réparer le message illisible d’un chauffeur. Ensuite, il retrouve les fiches oubliées et les répartit entre les équipes. La vue Flux lui permet de suivre le trajet de chaque relevé et de repérer une étape manquante.

Au premier démarrage du tamis en 4.1, le joueur entend le tapis par le téléphone de Rachel. En 4.2, le joueur rétablit les identifiants dans les résultats du tamis. Rachel peut enfin lire la destination A02 et lancer le drone de surface, qui collecte les déchets flottants. Son trajet relève du récit. Seuls les résultats du tamis modifient les mesures du sol dans ces missions. La liaison avec les appareils est propre à l’univers du jeu.

Au moulin, les deux drones rapportent les mesures des berges. Sur la station mobile, Rachel retrouve le fichier d’une sonde à la place de l’ordre du laboratoire. Le joueur répare le trajet des fichiers. Les reçus permettent de distinguer les deux passages du tamis de l’arrêt évité. Ils ne donnent aucune mesure de la mousse. Au dos des photos du moulin, Rachel a noté les numéros des équipes qui prélèvent l’eau.

Les prélèvements du pont des ateliers en 8.5 sont faits sous la pluie. Les Roches rejoignent la rivière en amont du pont et le Pré la rejoint sous le pont. Dans le carnet du pont, P désigne les six flacons. Dans celui des ruisseaux, les lettres P et R désignent les deux cours d’eau. Les identifiants sont propres au lot. À la parcelle, le joueur suivait les fiches du sol. Les flacons du pont mesurent l’eau.

Dans la v1, les trois flacons d’amont guident Rachel vers les Roches après 8.5. Le labo y trouve 56 unités sous la pluie. Les techniciens réparent la fuite et isolent le trop-plein. À la pluie suivante, le drone y mesure 2 unités. Le bassin reste à traiter. Ces événements sont racontés dans l’épilogue. Les exercices externes qui détaillent l’enquête sont en chantier.

Dans le prototype de 10.1, par temps sec, le ruisseau des Roches passe de 2 à 38 sur la traversée de la friche. En 10.3, sous la pluie, le trop-plein du bassin rejoint le ruisseau et le relevé aval atteint 56. La nuit des photos était pluvieuse. Le gardien consignait les vidanges clandestines du temps de l’usine. Sous la dalle, les techniciens remplacent le joint qui suintait même par temps sec et isolent le trop-plein. Les prélèvements du drone attestent le retour à 2, le reçu atteste la collecte de 24 unités dans les filtres et il en reste 36 confinées sur place. La surveillance continue.

Rachel ne peut pas envoyer le camion partout le même jour. Le seuil de tournée sert à fixer les priorités. Une tuile peut encore contenir de l’huile sans recevoir le camion. Selon la mission, Rachel compare la quantité d’un polluant ou le total par tuile. Après traitement, elle peut aussi fixer une cible ou un plafond par polluant. La parcelle affiche uniquement la consigne utile à la mission. Les cases arrondies ne permettent pas de placer un trait de seuil exact.

- **La carte** est découpée en **tuiles**. Chaque tuile a un relevé : un petit fichier JSON (identifiant, zone, type de terrain, polluants et concentrations).
- **La couleur d'une tuile** dit son état : polluée, en cours de traitement, traitée avec des résidus, propre, certifiée.
- **Le pipeline du joueur** lit les tuiles, les envoie vers des **stations de traitement**, et la carte se nettoie sous ses yeux, tuile par tuile, au rythme des tâches qui se terminent.
- Aucune connaissance disciplinaire n'est requise : des polluants (des couleurs et des noms), des stations, des contraintes.

Exemple de relevé :

```json
{ "tile": "B07", "zone": "B", "terrain": "sand", "pollutants": { "oil": 42, "metals": 8 } }
```

## Chaque concept naît d'un problème sur la carte

| Le problème que le joueur rencontre | Le concept qui le résout | Ce qu'il voit |
| --- | --- | --- |
| Lire le relevé d'une tuile et décider si elle est polluée | Groovy : maps, conditions, closures | La console indique la tuile et son état pour le polluant choisi |
| Il y a 50 tuiles, pas une | `channel.fromPath`, `view` | Un jeton par fichier passe dans la vue Flux et son chemin apparaît dans la console |
| Inutile de traiter les tuiles propres | `filter`, `map` | Les tuiles propres sont ignorées |
| Une première station de traitement | `process` | La tuile change de couleur |
| Traiter une tuile après l'autre prend une éternité | Parallélisme implicite | Plusieurs tuiles se nettoient en même temps |
| Chaque polluant demande une station différente | `branch` | Le flux se sépare en tuyaux colorés |
| Le traitement laisse un résidu qu'il faut traiter à son tour | Sorties nommées (`emit`), enchaînement | La tuile passe du rouge à l'orange, puis au vert |
| La coordinatrice envoie la liste des tuiles à traiter | `splitCsv` sur la feuille de mission | Le document se découpe en fiches |
| Une station a besoin du relevé **et** du type de terrain, noté dans le cadastre | `join` sur l'identifiant de tuile | Deux flux se rejoignent |
| Une barrière se construit pour une zone entière | `groupTuple` par zone | Les tuiles d'une zone se regroupent |
| Quelle station marche le mieux sur quel terrain ? | `combine` | Une grille d'essais |
| Le rapport final doit couvrir toute la carte | `collect` | La carte entière apparaît dans le rapport |
| On change une station en fin de chaîne : faut-il tout refaire ? | `-resume` | Les tuiles déjà propres restent vertes |
| Deux régions appliquent le « même » traitement et n'obtiennent pas la même couleur | Conteneurs | Le kit scellé donne enfin le même résultat partout |
| Prouver qu'une zone est propre avant de la rendre | nf-test | Un tampon « certifiée » sur la zone |
| Le carnet de terrain et les analyses sont dans deux ordres différents | `join`, `groupTuple` | Sous le pont, six flacons permettent de comparer les deux côtés |
| Le centre régional est saturé | Cloud, instances spot, budget | Des unités mobiles arrivent ; certaines sont rappelées en cours de route |

## Le fil d'Ariane : le passage à l'échelle

Le joueur commence par lire une fiche. Pour décider où aller avec Rachel, il doit ensuite recouper les relevés des équipes, du drone et du laboratoire. La v1 suit les actes 1 à 5 puis 8. Les autres étapes du programme initial restent hors campagne.

| Échelle | Actes | Ce qui change |
| --- | --- | --- |
| La parcelle | 1 à 3 | Quelques tuiles, on apprend à les lire et à les trier |
| La vallée | 4 et 5 | Des stations, des chaînes de traitement, des résidus |
| La région | 6 et 7 | Le vrai terrain : reprise, configuration, kits scellés, certification |
| La rivière | 8 | Les relevés du drone et les flacons du pont orientent Rachel vers la fuite |
| Le continent | 9 | La flotte mondiale d'unités mobiles, le budget |
| La source | 10 | Le dénouement |

## L'histoire

Décidé avec le propriétaire le 2026-12-15 (#68, revue `docs/revues/narration/`). Contexte de la vallée précisé le 2026-12-23.

Le joueur peut entrer directement dans un acte. Son premier briefing doit donc donner une raison d’agir, même sans la page d’accueil. Chaque mission part d’une question de terrain. Les résultats permettent de la résoudre et justifient le travail suivant.

Au dépôt, les 42 unités d’huile et les 8 de métaux de la tuile A01 se lisent sur la même fiche. La mesure des solvants manque. Le chauffeur emporte une pompe. Il reçoit uniquement A01 et B03, les deux sites de sa tournée au-dessus de 10 unités d’huile. A03 est à 10. Les bénévoles ramassent les gros morceaux de plastique avec des pinces et les débris flottants à l’épuisette. Les fragments pris dans la terre attendent le tamis. Les techniciens s’occupent de l’huile.

Les rives C et D forment un second chantier. En 1.4 et 1.5, les mêmes six relevés totalisent 100 unités. Sur les gros chantiers, le matériel encombre le sentier et les équipes doivent le fermer avec des barrières amovibles. Au-delà de 20 unités cumulées de plastique et d’huile, une déviation est prévue. C01, D02 et D03 en ont besoin. D01 reste ouverte à 20. Les deux seuils organisent les moyens de l’association dans le jeu. Le carnet de 1.6 porte sur une autre date. Sa note sur la mousse ne précise aucun lieu.

Au deuxième acte, les équipes identifient les lieux sur leurs photos. Le joueur suit les jetons dans la vue Flux et vérifie les sorties dans la console. Le premier canal transporte des chemins de fichiers. Le joueur sépare ensuite des bons de mission et transforme des chemins en positions à lire à la radio. Chaque mission porte sur son propre lot de fiches. Pour comparer une mesure avant et après nettoyage, il faut la paire de fichiers du même site en 2.4. B02 reste sans second relevé. En 2.5, le joueur raccorde le second canal à la console. Rachel retrouve les photos de A03 et B01 grâce aux identifiants. La mousse se voit sur ces photos rapportées par Rachel. Les tuiles représentent les mesures de pollution du sol.

À l’acte 4, le tamis mécanique sépare les fragments de plastique de la terre et le séparateur récupère l’huile à la surface de l’eau. Dans le pipeline, les canaux transportent les chemins des relevés et chaque tâche du process écrit de nouveaux fichiers. À l’acte 5, il faut aussi suivre les résidus jusqu’au dépôt.

- **Fil rouge : les polluants éternels (`forever`) reviennent.** Aucun agent n'en vient à bout, le filtre à charbon n'en retire qu'une partie, et ils réapparaissent de site en site, même après traitement. La source, en amont, n'est révélée qu'au dernier acte.
- **Les indices viennent des sorties du pipeline du joueur** (concentrations qui ne baissent pas, qui reviennent, qui montent vers l'amont), jamais du récit seul. Le récit pose la question ; la console y répond. À l’acte 1, la note du carnet soulève la question. Les premières comparaisons de mesures arrivent en 2.4.
- **Le dernier niveau de chaque acte révèle l'indice suivant** ; le premier niveau d'un acte qui change d'échelle dit ce qui casse (trop de tuiles, plus de maquette, machine vide, file saturée).
- **La dépollution réelle commence à l'acte 4** : c'est la première fois que le code du joueur change la parcelle, et le récit le dit.

| Acte | Indice lu dans les sorties du joueur |
| --- | --- |
| 1 | Le carnet de l’ancienne équipe mentionne la mousse sans en indiquer le lieu. |
| 2 | Avant/après le premier nettoyage de l'équipe de terrain : tout baisse, sauf les polluants éternels. |
| 3 | Le bilan : ils sont dans toutes les zones. La coordinatrice ouvre la vallée. |
| 4 | Aucune station ni aucun agent ne les efface ; le filtre à charbon les réduit. |
| 5 | Zéro émission sur la vallée, puis le relevé du lendemain : ils sont revenus en aval. |
| 6 | Les relevés traités de la zone D (6.4) : le séparateur laisse la mousse intacte, le filtre à charbon n'en retire qu'une partie. Le collègue (6.5) : chez lui aussi, plus épaisse vers l'amont. |
| 7 | Une zone certifiée s'est de nouveau salie. |
| 8 | Dans les flacons en amont du pont, les concentrations sont déjà plus élevées qu’en aval. |
| 9 | La flotte remonte le gradient ; le budget oblige à choisir où chercher. |
| 10 | La source, traitée ; *zero emit* sur toute la carte. |

- **Personnages** : deux, récurrents, humains, de fiction. **Rachel**, la **coordinatrice de mission**, et **Charles**, le **collègue d'une autre région** : leurs prénoms rendent hommage à Rachel Carson et à Charles Darwin (ADR 0031), sans nom de famille, sans biographie et sans citation attribuée aux personnes réelles. Ils parlent par leurs messages et leurs documents, jamais par un portrait. Rachel coordonne les équipes de terrain, confie les sites au joueur et ouvre chaque nouvelle échelle. Le collègue demande la recette (5.4), confie son pipeline (6.5) et n'obtient pas les mêmes résultats que le joueur avec le même pipeline (7.1), ce qui justifie le kit scellé. Pas d'animal mascotte.
- **Ton** : plein d'espoir, un peu d'humour, jamais moralisateur. La pollution est un problème à résoudre, pas un sermon.

## Glossaire (à compléter, jamais à contredire)

### Équipe du moulin

| Lieu ou matériel | Emploi dans le récit |
| --- | --- |
| Passerelle des roseaux | Six sites de l’essai sous budget, en amont des marches du moulin. |
| Marches du moulin | Repère fixe sur les deux photos prises à une nuit d’intervalle. |
| Drone de surface | Ramasse les débris dans son panier ou enregistre un relevé avec sa sonde. |
| Laboratoire | Prépare un ordre par site à partir des mesures et des priorités de Rachel. |
| Station mobile | Se rend seule au site désigné pour y passer le tamis. Renvoie aussi un reçu si elle reste au quai. |

### Polluants

Le jeu fonctionne avec des polluants abstraits identifiés par une couleur ; les noms réalistes ci-dessous donnent de la texture sans exiger de connaissance.

| Identifiant | Nom affiché | Couleur | Particularité |
| --- | --- | --- | --- |
| `oil` | Hydrocarbures | Bleu nuit, reflet irisé | Se traite bien, mais laisse des boues |
| `metals` | Métaux lourds | Rouille (ADR 0025) | Ne se dégrade pas : on l'extrait et on le stocke |
| `plastics` | Microplastiques | Rose | Retient parfois d'autres polluants : à séparer en premier |
| `solvents` | Solvants | Violet | Volatils : les traiter vite |
| `forever` | Polluants éternels | Blanc menthe (mousse) | Très difficiles : seule la station la plus chère en vient à bout |

### Stations de traitement

Aucune station n'est la meilleure partout ; ce sont ces compromis qui rendent la compétition intéressante.

| Identifiant | Nom affiché | Vitesse | Coût | Efficace contre | Résidu ou contrepartie |
| --- | --- | --- | --- | --- | --- |
| `sieve` | Tamis | Rapide | Faible | `plastics` | Libère les polluants retenus par les plastiques |
| `separator` | Séparateur | Moyenne | Moyen | `oil`, `solvents` | Boues à traiter |
| `filter` | Filtre à charbon | Rapide | Moyen | `solvents`, `forever` (partiel) | Filtres saturés à traiter |
| `extractor` | Extracteur | Lente | Élevé | `metals` | Métaux à stocker |
| `digester` | Digesteur | Lente | Faible | `oil`, boues | Peu de débit |
| `incinerator` | Incinérateur | Très rapide | Très élevé | Presque tout | Émissions dans l'air : grosse pénalité sur l'axe « résidus » |

### Résidus

Ce que laissent les stations (ADR 0011). Un relevé de résidus a la forme d'un relevé de tuile ; une station peut le traiter à son tour.

| Identifiant | Nom affiché | Laissé par |
| --- | --- | --- |
| `sludge` | Boues | Séparateur |
| `spent_filters` | Filtres saturés | Filtre à charbon |
| `stored_metals` | Métaux à stocker | Extracteur |
| `emissions` | Émissions dans l'air | Incinérateur |

### Valeurs des stations

La formule et la commande sont fixées par l'ADR 0011. Les valeurs ci-dessous sont de l'équilibrage : on peut les changer sans ADR, en modifiant ici et dans `packages/stations/src/table.ts` (la source pour le code), puis en réenregistrant les sorties de conformité.

| Station | Efficacité (% retiré) | Terrain (% de l'efficacité ; 100 sinon) | Résidus | Durée (s simulées) | Coût |
| --- | --- | --- | --- | --- | --- |
| `sieve` | plastics 90 | clay 80 | aucun | 10 | 1 |
| `separator` | oil 80, solvents 60 | clay 70, marsh 80 | `sludge` = 100 % de oil + solvents retirés | 30 | 3 |
| `filter` | solvents 85, forever 40 | urban 90 | `spent_filters` = 100 % du retiré | 15 | 3 |
| `extractor` | metals 90 | rock 70, clay 85 | `stored_metals` = 100 % du retiré | 60 | 8 |
| `digester` | oil 60, sludge 80 | marsh 120, urban 80 | aucun | 90 | 1 |
| `incinerator` | 95 sur tout, sauf metals et stored_metals (0) | — | `emissions` = 50 % du retiré | 5 | 15 |

### Terrains

`sand` (sable), `clay` (argile), `rock` (roche), `marsh` (marais), `urban` (urbain). Le terrain modifie l'efficacité de certaines stations (d'où les niveaux `join` et `combine`).

### Bidons

Les sorties du pipeline, à droite de l'écran de niveau (ADR 0015). Un bidon est une sortie de workflow du joueur (ADR 0018) ; il porte son nom et une règle d'acceptation (« hydrocarbures + solvants seulement », « sans hydrocarbures », « boues seulement »). Conforme, il est rendu ; un jeton refusé le fait échouer.

### Agents de dépollution

Décidé (ADR 0019). À côté des stations, des agents inspirés de techniques réelles, simplifiées. Un agent se **prépare** (process qui le fabrique) puis s'**applique** (process à deux entrées : le relevé et l'agent). Il **capture** (la matière captée est éliminée par un autre agent ou stockée) ou il **élimine**. Valeurs d'équilibrage à fixer avec l'implémentation.

| Identifiant | Nom affiché | Cible | Préparation | Effet | Laisse |
| --- | --- | --- | --- | --- | --- |
| `hair_boom` | Boudins de cheveux | Hydrocarbures | Tresser (rapide) | Capture ; un boudin par tuile, consommé | Boudins imbibés |
| `oil_bacteria` | Bactéries mangeuses d'hydrocarbures | Hydrocarbures | Cultiver (lent) | Élimine, lentement, mieux en marais | Rien |
| `oyster_mushroom` | Pleurotes | Boudins imbibés | Cultiver (lent) | Réunit les boudins du lot et convertit leur total en un stock commun | Compost, moitié du total arrondie vers le bas ([ADR 0026](adr/0026-agent-consumables.md)) |
| `metal_bacteria` | Bactéries fixatrices | Métaux lourds | Cultiver | Capture ; une culture sert toute une zone | Biomasse chargée, à stocker |
| `hyperaccumulator` | Plantes accumulatrices | Métaux lourds | Semer (très lent) | Capture, pas cher, très lent | Récolte chargée, à stocker |

Aucun agent ne vient à bout des polluants éternels : c'est l'affaire de l'incinérateur et du filtre à charbon. Un agent est une donnée (fiche, icône), jamais un être dessiné sur la carte.

### Documents de mission

Des CSV, distincts des relevés JSON des tuiles ; `splitCsv` en fait une **fiche** par ligne.

| Fichier | Nom affiché | Contenu | Tenu par |
| --- | --- | --- | --- |
| `mission.csv` | Feuille de mission | Les tuiles confiées au joueur : identifiant, zone, priorité | La coordinatrice de mission |
| `cadastre.csv` | Cadastre | Le terrain de chaque tuile, quand les relevés ne le notent pas | Le service de cartographie |
| `agents.csv` | Catalogue de l'atelier | Les agents disponibles : identifiant, cible, durée de préparation | L'atelier de la vallée |

## Direction artistique

- **Une parcelle en blocs isométriques illustrés en haute définition** (ADR 0021, ADR 0025, dans le style du pack Disgusting) : tuiles en bloc avec leur tranche de terre, chaque terrain dessiné (sable, argile craquelée, dalles de roche, eau et roseaux du marais, dalles urbaines), un décor discret qui ne porte aucune donnée, et des polluants en taches reconnaissables à leur forme (flaque noire irisée, rouille, confettis, nappe violette, mousse blanche) dont la taille suit la charge. Dépolluer efface les taches. Autour, une interface sobre de données : jetons et fiche en 16 bits (ADR 0020), typographie de console. Rien de Terra Nil (images, paysage peint continu ou qui reverdit, machines, biomes et animaux à réintroduire), rien de Gitvana, ni personnage ni animal mascotte sur la carte.
- Dans un niveau, l'écran montre les tuiles au départ, le flux du pipeline et les tuiles à l'arrivée ; la grande carte est l'écran de campagne, entre deux niveaux (ADR 0015, `12-ecran-de-jeu.md`).
- Palette accessible (daltonisme) : la couleur n'est jamais la seule information (motif ou icône par polluant).
