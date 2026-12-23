# Relecture des actes 1 à 3 · Étape 09

**Que sait le joueur avant que Rachel lui donne la réponse ?** Il doit pouvoir distinguer une mesure d’une consigne, puis savoir de quelle visite vient une fiche. En 2.5, six noms de fichiers ne suffisaient pas à localiser deux photos. Les indices de terrain arrivent désormais avant la résolution.

Relecture du 23 décembre 2026 à partir de `f6c191d`. Pour chaque mission, comparaison des titres, récits, objectifs, trois indices et débriefs FR/EN avec les données, scripts de départ, solutions et contrôles. Les passages ci-dessous portent sur les textes et le simulateur. La compréhension par un débutant reste à observer.

## Acte 1 · À qui sert le classement ?

| Mission | Vérification FR/EN |
| --- | --- |
| 1.1 | La tablette a enregistré A01. Le joueur recopie trois valeurs, puis le chauffeur lit A01, A et 42 à la place des noms de variables. |
| 1.2 | Le 8 au dos de la fiche désigne les métaux. Pour les solvants, `null` et `false` montrent que la clé manque. |
| 1.3 | **Précisé** le sens de `clean` pour le camion. Le zéro d’A03 est provisoire. Seule A01 dépasse 10 en huile. B02 attend avec 6. |
| 1.4 | Sur A02, `clean` pour le camion reste compatible avec 15 unités de plastique. Les équipes à pied ont besoin du total des six fiches, 108. |
| 1.5 | A03 reçoit 4 unités de `forever` et B02 en reçoit 3 en plus des 6 d’huile. Les deux restent sous la priorité des barrières. Deux sites par zone la dépassent. |
| 1.6 | Le carnet ancien compte deux relevés d’huile positifs, A01 et B01. Il reste impossible d’attribuer la note en marge à un site. |

Dernier passage en 1.6. Rachel demande des photos numérotées pour la prochaine sortie.

## Acte 2 · De quelle visite vient la fiche ?

| Mission | Vérification FR/EN |
| --- | --- |
| 2.1 | Le canal transporte huit chemins issus de la tablette des bénévoles. Le second lancement avec C07 en donne neuf. |
| 2.2 | **Daté** le lot des essais de la semaine précédente. Il explique les 16 unités d’huile de B02 face aux 6 de la veille. Le script distribue les trois identifiants du jour dans l’ordre A01, A03, B02. |
| 2.3 | **Précisé** le format radio et retiré la déduction d’une dernière position. Le nom C01 permet d’identifier la zone C, indépendamment de l’ordre des chemins. |
| 2.4 | **Rattaché** le dossier des techniciens aux mêmes essais. `B02_before.json` contient 16. Il manque le fichier après intervention. Les trois paires complètes gardent les mêmes valeurs de `forever`. |
| 2.5 | **Avancé** les indices des photos. Les rochers en A et les marches en ville en B identifient A03 et B01 sur la carte. Le joueur rétablit les six positions dans les messages réunis par `mix`. |

Dernier passage en 2.5. La mousse sur les marches de B01 justifie de ressortir les deux mesures des essais. Les solvants passent de 20 à 6 et la valeur de `forever` reste à 5. Les photos seules ne donnent aucune mesure.

## Acte 3 · Comment distribuer quatre arrêts ?

| Mission | Vérification FR/EN |
| --- | --- |
| 3.1 | **Identifié** le nouveau lot de six fiches. Le script ouvre les JSON. A02 et B02 restent en attente avec des totaux de 4 et 6. |
| 3.2 | **Précisé** que Rachel exporte les quatre arrêts de son tableur dans `mission.csv`. Le script du relais lit l’en-tête et associe chaque fiche au chemin du JSON. A01 et B01 sont prioritaires. |
| 3.3 | **Distingué** le tri des fiches et le traitement. Pour cette tournée, la clé `oil` du JSON dirige A01 et B03 vers le séparateur. Rachel lit les deux listes à la radio. L’atelier retrouve A03 et B01. |
| 3.4 | **Identifié** le bureau qui fournit `cadastre.csv`. La jointure avec `mission.csv` apporte le terrain aux quatre fiches. C07 est uniquement au cadastre. |
| 3.5 | **Précisé** que le magasin compte les arrêts du CSV. Regrouper les quatre fiches par zone donne deux accès à fermer au verger. |
| 3.6 | L’atelier fournit `agents.csv`. Le script croise les deux agents ciblant l’huile avec les deux arrêts concernés de `mission.csv`. L’atelier reçoit un programme de quatre essais. |
| 3.7 | **Aligné** l’objectif et les indices sur le contrôle de `toList`. Le laboratoire ajoute 3 aux 12 de métaux sur A03. Les quatre paires conservent le lien entre chaque photo et son total. |

Dernier passage en 3.7. Les fiches d’A03 et B01 confirment la présence de polluants éternels dans les deux zones. Le premier traitement piloté par le joueur reste en 4.1.

## Contrôles locaux

Le lecteur du pack accepte les niveaux. Sous Node 24, le simulateur a joué les 18 départs et les 18 solutions sur 20 graines, avec la variante C07 en plus pour la solution de 2.1. Chaque départ manque sa cible, chaque solution retrouve les lignes attendues. La comparaison des YAML décodés avec `f6c191d` confirme que seuls les champs de texte changent. Cette vérification ne comprend ni nouvelle exécution native ni essai du navigateur.
