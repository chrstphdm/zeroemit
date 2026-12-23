# 0033 — Les fichiers de la tournée

Statut proposé, 23 décembre 2026. Prototype local de la mission 5.6, suivi dans [#68](https://github.com/chrstphdm/zeroemit/issues/68).

## Contexte

À la passerelle, le joueur sait déjà enchaîner des traitements. Au moulin, le tamis reste au quai alors que les drones sont rentrés. Comment savoir si la station mobile a bien reçu un ordre du laboratoire ? Imprimer les mesures du drone ne suffit pas à le prouver.

## Décision proposée

Décrire chaque opération par ce qui arrive, ce que fait le programme appelé et ce qu’il produit. Un [processus Nextflow](https://docs.seqera.io/nextflow/process) décrit une opération réutilisable. Une tâche est une exécution de ce processus. Le [workflow](https://docs.seqera.io/nextflow/workflow) relie les étapes par des canaux. Une entrée `path` rend le fichier disponible dans le répertoire de la tâche. Dans le jeu, les commandes de l’association interprètent son contenu.

| Opération du script | Entrée de la tâche | Programme de l’association | Fichier produit |
| --- | --- | --- | --- |
| DRONE | Relevé JSON déjà enregistré à bord | `field drone` exporte la mesure de plastique du site | `sample.csv` avec `tile,terrain,plastics` |
| LAB | Un relevé CSV | `field lab` ajoute la décision de Rachel | `order.csv` avec la colonne supplémentaire `action` |
| MOBILE | Un ordre CSV | `field mobile` simule le départ et le tamisage ou confirme l’attente | `receipt.csv` avec `tile,action,before,after` |

La sonde a déjà mesuré les trois sites. Relancer le script repart du même lot. À A03, le laboratoire lit 10, écrit `hold` et la station accuse réception sans se déplacer. Pour A01 et A02, elle reçoit `sieve`. Les plafonds de deux tâches DRONE et d’une tâche MOBILE s’appliquent séparément. Ils ne déterminent ni la trajectoire, ni l’ordre des visites. Le pilote automatique et la batterie appartiennent au scénario. Aucun programme ne commande du matériel réel.

Chaque tâche écrit une ligne de données sous son propre en-tête. Les trois reçus ont le même nom dans trois répertoires distincts. [`splitCsv(header: true)`](https://docs.seqera.io/nextflow/reference/operator#splitcsv) lit les fichiers reçus du dernier canal. L’évaluation compare les lignes sans imposer leur ordre. Le tableau les classe par identifiant pour le lecteur. Le mode brut montre les trois chemins et les trois contenus.

## Conséquences

- Pour une feuille de route, un catalogue, un ordre ou un reçu, préférer le CSV avec en-tête. Le lecteur accepte aussi les TSV simples. Les exemples du niveau sont en CSV. Les colonnes de ce lot contiennent uniquement des identifiants et des entiers. En cas de guillemets ou de tableau irrégulier, conserver le texte brut.
- Les relevés d’origine ont des clés de polluants variables. Garder la distinction entre mesure absente et zéro, ainsi que les formats des [niveaux](0009-format-niveau-v1.md) et des [stations](0011-stations.md). Aucune migration des sauvegardes.
- L’adaptateur `field` appartient à `packages/stations`. Il utilise le même calcul de tamisage que les missions précédentes. L’enregistreur natif installe la commande dans le dossier temporaire du test. L’image des stations, le langage et le moteur générique restent inchangés.
- Contrôler les chemins effectivement préparés entre tâches, les neuf fichiers, les plafonds de concurrence et le reçu de chaque site. La carte ne change qu’après vérification de la chaîne entière. Une sortie fabriquée à la console ne déplace aucune station.
- Un ordre exécuté sur une vraie machine exigerait un protocole propre au fabricant. La [reprise de tâches par Nextflow](https://docs.seqera.io/nextflow/cache-and-resume) ne suffit pas à garantir qu’une intervention physique a eu lieu exactement une fois.

## Options écartées

Un export global du répertoire de travail masquerait les pièces à comparer. Une tâche par geste du moteur du drone ferait dépendre le cours du matériel. Conserver une étape séparée lorsque le joueur peut identifier son entrée, sa sortie et l’erreur à diagnostiquer.
