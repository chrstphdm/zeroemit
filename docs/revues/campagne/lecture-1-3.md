# Relecture des actes 1 à 3 · Étape 09

Mise à jour de la première tournée après les retours de bêta du 23 décembre (#68).

**Que sait le joueur avant que Rachel lui donne la réponse ?** Il doit pouvoir distinguer une mesure d’une consigne, puis savoir de quelle visite vient une fiche. En 2.5, la console montre les trois fiches de la rive A. La rive B manque encore.

Relecture du 23 décembre 2026 à partir de `f6c191d`. Pour chaque mission, comparaison des titres, récits, objectifs, trois indices et débriefs FR/EN avec les données, scripts de départ, solutions et contrôles. Les passages ci-dessous portent sur les textes et le simulateur. La compréhension par un débutant reste à observer.

## Acte 1 · À qui sert le classement ?

| Mission | Vérification FR/EN |
| --- | --- |
| 1.1 | La tablette a enregistré A01. Le joueur recopie trois valeurs, puis le chauffeur lit A01, A et 42 à la place des noms de variables. |
| 1.2 | La fiche A01 porte ses libellés, les mesures 42 et 8 et une clé de solvants absente. |
| 1.3 | La pompe dessert A01 et B03. A03 reste à 10 et les 15 unités de plastique de A02 ne font pas déplacer le camion. |
| 1.4 | Les bénévoles distinguent le ramassage à la pince, à l’épuisette et le futur passage du tamis. Les sites C et D totalisent 100 unités. |
| 1.5 | Les barrières ferment le sentier sur les chantiers de plus de 20 unités. C01, D02 et D03 sont retenues. |
| 1.6 | Le carnet ancien compte deux relevés d’huile positifs, A01 et B01. Il reste impossible d’attribuer la note en marge à un site. |

Dernier passage en 1.6. Rachel demande des photos numérotées pour la prochaine sortie.

## Acte 2 · De quelle visite vient la fiche ?

| Mission | Vérification FR/EN |
| --- | --- |
| 2.1 | Le canal transporte huit chemins issus de la tablette des bénévoles. Le second lancement avec C07 en donne neuf. |
| 2.2 | **Daté** le lot des essais de la semaine précédente. Il explique les 16 unités d’huile de B02 face aux 6 de la veille. Le script distribue les trois identifiants du jour dans l’ordre A01, A03, B02. |
| 2.3 | La radio retrouve les deux berges C et D et le point E01 plus loin. |
| 2.4 | Le tuple contient le numéro puis les deux fichiers triés par nom. B02 reste sans paire. |
| 2.5 | Seules les trois fiches de A arrivent. Le joueur ajoute `mix` pour recevoir les six messages dans un ordre indifférent. |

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
