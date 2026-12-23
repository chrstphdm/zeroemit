# 0026 — Fabrication et consommation des premiers agents

- Statut : proposé pour 4.5, 4.6 et 4.8. Règle de jeu de 5.2 acceptée par le propriétaire le 2026-12-23.
- Date : 2026-12-15

## Contexte

ADR 0019 prévoit les agents, leur préparation et leur application, sans fixer les commandes. Le niveau 4.5 doit enseigner deux entrées de file, la pénurie et flatten.

## Décision proposée

Deux nouvelles sous-commandes additives de `station`, implémentées dans un seul module pur, appelé par la CLI et la capacité injectée par le jeu :

- `station braid --agent hair_boom --out booms.json --count N` : N entier 1..64, liste JSON de jetons distincts boom-1 à boom-N ; une seule fabrication dans cette leçon, à partir de la fiche du catalogue. Ce sont des identifiants locaux au lot, pas des identifiants mondiaux.
- `station hair_boom --in reading.json --boom boom-N --out treated.json --residue residue.json` : capture floor(60 % de oil), tous les autres polluants conservés, nouveau résidu soaked_booms contenant la quantité capturée. Les deux sorties ont le format de relevé existant. Les noms de fichiers sont simples et distincts. La valeur de 60 % est un équilibrage provisoire du jeu, pas une affirmation de rendement réel. Les stations historiques ne traitent pas encore ce nouveau résidu.

Une tâche consomme un item de chaque file. Les deux files conservent leur ordre local, sans produit cartésien ; les items restants ne lancent aucune tâche. La trace enregistre les deux parents, sans nouveau type d'événement. La capacité virtuelle vérifie que le jeton interpolé dans la commande correspond à celui reçu. Le contrôle pédagogique vérifie aussi le lot effectivement fabriqué, les jetons distincts et leur filiation via flatten. Le simulateur ne dépend pas du métier ; le host appelle le module pur. La CLI native ne maintient aucun état global de stock : la consommation des items vient de Nextflow, et le contrôle du jeu refuse les jetons dupliqués ou artificiels.

## Conséquences

La CI compare les fichiers natifs de la solution et vérifie indépendamment la pénurie du starter, sans imposer l'identité des deux tuiles traitées. Les contrôles de provenance détaillée restent côté simulateur. Les extensions ci-dessous précisent les cultures partageables, certains coûts et le traitement des boudins imbibés. Aucun changement de format Trace V2.

## Options écartées

Un compteur global caché ne permettrait pas d'enseigner les channels. Une nouvelle implémentation des traitements en shell divergerait du modèle. La règle 60 % n'a aucune vocation scientifique.

## Extension proposée — culture partageable (4.6)

`station cultivate --agent oil_bacteria --out culture.json` produit une fiche JSON {id: culture-1, agent: oil_bacteria}. `station oil_bacteria --in reading.json --culture culture-1 --out treated.json --threshold T` retire au maximum floor(70 % de oil), ou 80 % en marais, sans descendre sous le seuil T lorsque la valeur initiale lui est supérieure. Les autres polluants restent inchangés ; aucune nouvelle matière résiduelle dans ce modèle d'élimination. Coefficients provisoires et unités abstraites, non des performances biologiques ni un modèle de minéralisation. Une préparation dans la leçon. Le seuil ne garantit pas que la cible soit atteinte.

La culture et le seuil peuvent être des canaux de valeur : une émission unique, réutilisée par chaque tâche. Le navigateur vérifie la correspondance des valeurs interpolées avec les entrées reçues ; les boudins restent des consommables de file. Aucun temps natif inventé. Pas de modification des stations historiques.

## Extension proposée — coût du premier défi (4.8)

Pour le défi à un seul boudin : fabrication du lot de 1 = 1 crédit, application = 2 crédits. Ces coûts provisoires sont des règles de jeu, non des coûts économiques réels ; ils ne changent pas le rendement ni les commandes. Une fabrication inutilisée est facturée. Les lots de plusieurs boudins, cultures et autres coûts d'agents ne sont pas évalués par ce contrôle. Les coûts des stations restent ceux de STATIONS (ADR 0011).

## Extension 5.2 — un seul stock de compost

Le 2026-12-23, le propriétaire a retenu une règle d’équilibrage pour les données fictives du jeu. La tâche additionne les quantités de `soaked_booms` du lot, puis calcule `floor(total / 2)` **une seule fois**. Le compost rejoint le stock commun de l’atelier. Les tuiles d’origine restent identifiables dans le fichier de stock. Le coût est reporté au défi 5.5 et le score reste inchangé.

Les deux hôtes utilisent le même code dans `packages/stations`. La préparation `station cultivate --agent oyster_mushroom --out culture.json` émet une fiche avec `id` égal à `culture-1` et `agent` égal à `oyster_mushroom`. Comme en 4.6, le jeu vérifie que le jeton reçu correspond à la commande. L’identifiant est local à la préparation. Pour vérifier le choix de l’agent, le niveau peut aussi contrôler la fiche produite.

La commande `station oyster_mushroom --culture culture-1 --out compost.json --in F1 [F2 …]` accepte un ou plusieurs relevés au format de l’ADR 0011. Tous les noms de fichiers sont simples et distincts. Chaque relevé contient uniquement `soaked_booms` dans `pollutants`, avec une quantité entière positive ou nulle. L’identifiant de tuile respecte le format du niveau et correspond à sa zone. Un doublon de tuile ou un total dépassant les entiers exacts est refusé. Une erreur de commande donne le code 2 et une erreur de données le code 3, sans écriture partielle.

Le fichier unique garde l’ordre des clés ci-dessous, deux espaces d’indentation et un saut de ligne final. Les tuiles sont triées par identifiant, quel que soit l’ordre d’arrivée des fichiers. Les quantités 60, 48 et 30 donnent ce résultat.

```json
{
  "tiles": [
    "A01",
    "A02",
    "A03"
  ],
  "soaked_booms": 138,
  "compost": 69
}
```

Le champ `soaked_booms` conserve le total reçu à titre de bilan. Seules les 69 unités de compost sont à compter dans le stock final. Cette commande laisse les relevés des tuiles et la table des stations de l’ADR 0011 inchangés.

## Extension 5.5 — zéro émission

Le propriétaire a retenu un budget de 14 crédits pour six sites. Chaque site reçoit un seul traitement et garde au plus 40 unités de chaque polluant. « Zéro émission » signifie que la tournée ne laisse aucun résidu à évacuer. Le bilan distingue la pollution encore présente sur les sites des déchets du traitement.

La fabrication coûte 1 crédit par boudin, la pose 2 par boudin. La préparation de la culture de pleurotes et la livraison groupée des boudins imbibés coûtent chacune 1 crédit. Les machines gardent les coûts de l’ADR 0011. Les coûts sont imputés aux tâches réalisées, même quand les ressources préparées restent inutilisées.

La référence traite les plastiques au tamis et rassemble les trois boudins imbibés. Elle dépense 14 crédits et produit 69 unités de compost. Avec le digesteur à la place des boudins, la tournée coûte 6 crédits. Un partage des sites entre ces deux filières est également admis. Le jeu recalcule les résidus à partir des fichiers réellement livrés et vérifie la provenance des jetons. Aucun changement de score ni de syntaxe Nextflow.
