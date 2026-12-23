# Des programmes de Charles au reçu du bassin

Relecture du 23 décembre 2026 sur `f6c191d`, avec les corrections de cette branche. Pour chaque mission, comparaison du récit, de la consigne, des trois indices et du débrief en français et en anglais avec le départ, la solution et les contrôles. Les programmes, fichiers de données et tests restent inchangés.

**La question à poser au joueur** — Dans quel fichier peux-tu vérifier ce que Rachel vient d’annoncer ? Les chiffres des anciens postes en 7.1 et l’inspection du bassin en 10.3 relèvent du récit. Le programme permet de vérifier le résultat du kit et le bilan de la tournée.

## Acte 7 · Dernier passage vérifié en 7.5

| Mission | Preuve et décision FR/EN |
| --- | --- |
| [7.1](../../../levels/act-07-sealed-kits/01-sealed-kit.yaml) | Les sondes de 6.7 s’accordent sur 20 unités d’huile à F02. Charles annonce 5 après traitement et le portable en indique 4. Le dialogue précise l’écart. Le débrief fait chercher `F02.treated.json` sous `work/` pour y lire les 4 unités du kit. La console ne donne que les noms des fichiers. Les tests vérifient les trois tâches, sans rejouer les anciennes versions. |
| [7.2](../../../levels/act-07-sealed-kits/02-missing-in-the-kit.yaml) | Le diagnostic part de la tâche `FINISH` en échec, quel que soit le premier site traité. Elle reçoit le fichier de boues du séparateur. Une fois le kit accessible aux deux processus, il reste 1, 3 et 7 unités sur G01 à G03. |
| [7.3](../../../levels/act-07-sealed-kits/03-station-certificate.yaml) | Le texte explique le retour à `bin/station` pour injecter la panne. Pour H01, le test lit 9 unités dans le relevé traité et 33 dans les boues. Un code de succès seul laisserait passer la panne. |
| [7.4](../../../levels/act-07-sealed-kits/04-zone-certificate.yaml) | Gardé. Le certificat compare les fichiers traités et les résidus de trois sites. La CLI met tour à tour en panne le séparateur et le digesteur. |
| [7.5](../../../levels/act-07-sealed-kits/05-outdated-certificate.yaml) | Gardé. Le filtre explique les sorties supplémentaires. Les empreintes des trois résidus retrouvent leurs valeurs d’origine quand le digesteur lit les boues. La mousse du lendemain à J02 vient du signalement de l’équipe, hors du certificat. |

## Acte 8 · Dernier passage vérifié en 8.5

| Mission | Preuve et décision FR/EN |
| --- | --- |
| [8.1](../../../levels/act-08-regional-centre/01-regional-queue.yaml) | Le récit précise ce que lit la console dans chaque `treated.json`. Le tamis laisse 2 unités de plastique sur chaque plage. Les valeurs 2 à 14 affichées pour K01 à K06 concernent les polluants éternels, inchangés par le tamis. |
| [8.2](../../../levels/act-08-regional-centre/02-station-resources.yaml) | Gardé. De 16 à 24 à l’ouest, de 13 à 11 à l’est. La barque part vers L03. La file `river` demande 2 cœurs, 2 GB et une limite de 10 minutes par tâche. Le choix de la rivière reste narratif. |
| [8.3](../../../levels/act-08-regional-centre/03-retry-upstream.yaml) | La tablette transmet au centre le relevé de la sonde M01. Sous le minimum simulé de 6 GB, l’essai à 4 GB échoue. Celui à 8 GB conserve les 31 unités de polluants éternels. Les branches arrêtent la barque. |
| [8.4](../../../levels/act-08-regional-centre/04-three-slots.yaml) | Le drone transmet les relevés numérotés vers l’amont. Le passage de 32 à 47 entre N04 et N05 se lit par identifiant, indépendamment de l’ordre des six tâches réparties en deux séries. |
| [8.5](../../../levels/act-08-regional-centre/05-bridge-survey.yaml) | Le laboratoire fournit un fichier par flacon. Sous la pluie, P04 à P06 atteignent déjà 47 à 48 en amont du pont, contre 31 à 32 en aval. Le budget porte sur les six tâches et compte les cœurs réservés. |

## Acte 10 · Dernier passage vérifié en 10.3

Le parcours passe du pont aux ruisseaux, puis au bassin. L’acte 9 et la mission 10.2 sont reportés avec le cloud.

| Mission | Preuve et décision FR/EN |
| --- | --- |
| [10.1](../../../levels/act-10-the-source/01-trace-the-source.yaml) | Rachel partage le souvenir des mûres. Elle change de carnet. P désigne maintenant le Pré, où les mesures restent à 3. Aux Roches, elles passent de 2 à 38 par temps sec. Le texte nomme la sortie `treated` du tamis local. Le test supplémentaire de sens impose 17 puis 9, même quand la mesure diminue. |
| [10.3](../../../levels/act-10-the-source/03-zero-emit.yaml) | Les techniciens repèrent un joint qui suinte à sec et un trop-plein actif sous la pluie. Après travaux, le drone fournit les quatre mesures de `map/drone.csv`, dont R02 à 2 contre 56 avant travaux. Le dépôt fournit `map/receipt.csv`. Le workflow rapproche le reçu de `spent.json` et compare les sites par identifiant. Le filtre laisse 36 unités sur 60 et en capte 24, toutes collectées. Le rejet est nul. Les plafonds portent séparément sur le bassin (40) et chaque prélèvement (5). |

**Limite de la preuve.** Les mesures des ruisseaux ne s’additionnent pas au bilan du bassin. Les tests refusent un échantillon manquant, un reçu à 23 ou un rejet à 1. Ils ne démontrent ni la cause physique du rejet ni une dépollution définitive. La compréhension du joueur reste à observer.

Contrôles de cette relecture sur macOS avec Node 24.23.0. Les douze définitions exécutables et leurs contrôles sont identiques à la base. Les quatorze README produits par la CLI contiennent le récit et la consigne dans la langue choisie. La commande locale du séparateur donne 4 pour l’huile de F02. Les 25 sorties du tamis de l’acte 8 concordent avec le calcul des stations. Les solutions de 10.1 et 10.3 passent avec Nextflow et leurs six tests nf-test. Aucun nouvel essai Apptainer ou navigateur dans ce contrôle.
