# Esquisse — Les agents de dépollution : préparer, appliquer, capturer, éliminer

> **Statut : esquisse retenue, décision proposée dans l'ADR 0019** (machines et agents coexistent ; catalogue de modules pour le jalon des actes 4 et 5 ; meta maps en fil continu ; un niveau sur les pipelines distants ; rien sur nf-core pour l'instant). Le curriculum à jour est dans `06-curriculum.md`.
>
> Texte d'origine : On veut savoir si l'univers actuel (ADR 0006) peut porter des chaînes de fabrication en plusieurs étapes, ou s'il faut changer de métaphore. Si l'esquisse convainc, elle deviendra un ADR et des changements au glossaire (`02-univers.md`) et au curriculum (`06-curriculum.md`).
>
> Les pipelines du dossier [`valorisation/`](valorisation/) passent `nextflow lint` et ont tourné avec Nextflow 26.10.7. Leurs scripts (`echo`, `cat`) remplacent les stations, qui n'existent pas encore.

## L'idée

Aujourd'hui, le joueur envoie des tuiles à des machines (les stations) et traite leurs résidus. Il ne fabrique rien. Or les vrais pipelines Nextflow fabriquent sans cesse des produits intermédiaires : un index construit une fois puis lu par chaque échantillon, des résultats regroupés puis combinés.

**Les agents de dépollution** : à côté des machines, le joueur dispose d'agents inspirés de techniques réelles. Il doit les **préparer** (cultiver, tresser) avant de les **appliquer**. Certains **capturent** un polluant sans le détruire, et ce qu'ils ont capturé doit ensuite être **éliminé** par un autre agent, ou **stocké**.

Les techniques existent, et le jeu les simplifie sans les trahir :
- des boudins de cheveux absorbent le pétrole et ont servi lors de vraies marées noires ;
- des bactéries dégradent les hydrocarbures ;
- d'autres bactéries fixent les métaux lourds ;
- des champignons (les pleurotes) sont étudiés pour dégrader les hydrocarbures ;
- des plantes accumulent les métaux.

C'est un univers concret, plein d'espoir, qui n'exige aucune connaissance : un agent est un nom, une cible, un temps de préparation.

**Ce que les agents apportent à l'enseignement** : une intuition physique des deux sortes de channels.
- **Un boudin s'use** : une tuile par boudin. C'est un channel de file, dont chaque élément est consommé.
- **Une culture de bactéries se partage** : préparée une fois, elle sert à toutes les tuiles. C'est un channel de valeur.

Le joueur n'a plus à mémoriser la règle : il la comprend.

## Le catalogue des agents (`splitCsv`)

Les agents arrivent par un document de mission de plus (voir `02-univers.md`) : **le catalogue de l'atelier**, `agents.csv`, une ligne par agent.

```csv
agent,target,prep_days
hair_boom,oil,1
metal_bacteria,metals,3
oyster_mushroom,oil,10
```

Le joueur le lit avec `splitCsv(header: true)`, choisit les agents qui visent ses polluants avec `filter`, et compare les agents aux terrains avec `combine` (acte 3, « quel agent marche le mieux sur quel terrain ? »). Le catalogue sert donc dès l'acte 3, puis devient l'entrée des préparations aux actes 4 et 5.

## Termes proposés (à ajouter au glossaire si l'esquisse est retenue)

| Identifiant | Nom affiché | Inspiré de | Cible | Préparation | Effet | Laisse |
| --- | --- | --- | --- | --- | --- | --- |
| `hair_boom` | Boudins de cheveux | Barrages absorbants en cheveux | Hydrocarbures | Tresser (rapide), à partir des dons de cheveux | **Capture** ; un boudin par tuile, consommé | Boudins imbibés |
| `oil_bacteria` | Bactéries mangeuses d'hydrocarbures | Biodégradation des marées noires | Hydrocarbures | Cultiver (lent) | **Élimine**, lentement, mieux en marais | Rien |
| `oyster_mushroom` | Pleurotes | Mycoremédiation | Boudins imbibés | Cultiver (lent) | **Élimine** ce que les boudins ont capturé | Compost |
| `metal_bacteria` | Bactéries fixatrices | Fixation des métaux par des bactéries | Métaux lourds | Cultiver | **Capture** ; une culture sert toute une zone | Biomasse chargée, à stocker |
| `hyperaccumulator` | Plantes accumulatrices | Phytoextraction | Métaux lourds | Semer (très lent) | **Capture**, pas cher, très lent | Récolte chargée, à stocker |

La matière qui reste a deux issues :
- **la capture puis l'élimination**, comme les boudins imbibés que les pleurotes dégradent ;
- **le stock**, comme la biomasse chargée de métaux, qui ne se dégrade pas, conformément au glossaire, qui dit des métaux : « on l'extrait et on le stocke ».

**Les polluants éternels restent l'affaire de l'incinérateur et du filtre à charbon.** Aucun agent ne les élimine. C'est fidèle à la réalité, et cela garde un défi pour la fin du jeu.

**Esthétique** : les agents sont des **données** (une fiche, une icône, une ligne du catalogue), jamais des êtres dessinés sur la carte. On reste loin de Terra Nil (pas de biomes, pas de végétation qui pousse sur les tuiles).

**Contrat des stations** : appliquer un agent demande deux entrées (le relevé et l'agent préparé). Le contrat actuel, `station <id> --in … --out …` (ADR 0011), n'en prend qu'une : il faudra l'étendre, par un ADR.

## Six esquisses de niveaux

### E1 · Acte 3 · « Le catalogue de l'atelier » (A)

- **Sur la carte** : la coordinatrice envoie le catalogue des agents. Quel agent essayer sur quelles tuiles ?
- **Nextflow** :
  - `splitCsv(header: true)` sur `agents.csv` ;
  - `filter` sur la cible ;
  - `combine` avec les tuiles pour lister les essais (agent × tuile).
- **Bidon** : `essais`, avec la règle « une paire par tuile polluée et par agent qui vise un de ses polluants ».

### E2 · Acte 4 · « Les boudins de cheveux » (A)

- **Sur la carte** : du pétrole sur quatre tuiles de la zone N. Les salons de coiffure de la vallée ont donné des cheveux ; on tresse des boudins, un par tuile.
- **Chaîne** :
  - `BRAID` tresse N boudins ;
  - `ABSORB` applique un boudin à chaque tuile ;
  - les boudins imbibés partent au stock.
- **Nextflow** : un process qui produit plusieurs fichiers (`path 'boom_*.txt'`), `flatten`, puis un process à deux entrées qui **consomme** un boudin par tâche. Pipeline vérifié : [`valorisation/boudins/main.nf`](valorisation/boudins/main.nf).
- **Vérifié avec Nextflow 26.10.7** : avec 3 boudins pour 4 tuiles, 3 tâches `ABSORB` seulement, sans erreur ; la quatrième tuile attend. Le joueur doit compter les tuiles pour tresser assez de boudins (`count`, ou une valeur calculée).
- **Bidons** :
  - `absorbed` : toutes les tuiles N, « sans hydrocarbures » ;
  - `stock_boudins` : « boudins imbibés seulement ».

### E3 · Acte 4 · « Une seule tuile traitée » (R, réparer)

- **Sur la carte** : la zone M a des métaux lourds. On cultive des bactéries fixatrices, une seule fois pour toute la zone. Le code de départ lit l'agent dans le catalogue, prépare la culture et l'applique… et une seule tuile est traitée.
- **Vérifié avec Nextflow 26.10.7** ([`valorisation/culture/une-seule-tuile.nf`](valorisation/culture/une-seule-tuile.nf)) :
  - la ligne du catalogue sort de `splitCsv` dans un channel de file ;
  - la culture aussi est donc un channel de file, d'un seul élément ;
  - `FIX` ne tourne qu'une fois, sans erreur.

  La correction (`culture.first()`, qui donne un channel de valeur) traite les quatre tuiles ([`toute-la-zone.nf`](valorisation/culture/toute-la-zone.nf)).
- **À l'écran** : la culture est un jeton sur une ligne pleine. La première tâche le **consomme**, et les trois autres tuiles attendent devant `FIX`. Une fois corrigée, la ligne devient crème (channel de valeur, ADR 0015) : le jeton reste en place, et chaque poste vient le lire.
- **Bidon** : `fixed`, avec `tiles: [M01, M02, M03, M04]`. Il échoue avec « il manque M01, M03, M04 » (ou d'autres : cela dépend de l'ordre).
- **Ce que le joueur apprend** : la différence entre channel de file et channel de valeur, l'un des pièges les plus fréquents de Nextflow, rendu évident par l'image : une culture se partage, un boudin s'use.

### E4 · Acte 5 · « Capturer, puis éliminer » (A)

- **Sur la carte** : les boudins imbibés du stock (E2) ne peuvent pas rester là. Les pleurotes les dégradent, mais leur culture est lente.
- **Chaîne** :
  - pendant que les boudins absorbent, tuile par tuile, la culture de pleurotes pousse **en parallèle** ;
  - quand tous les boudins sont imbibés (`collect`), on les met **ensemble** sous les pleurotes ;
  - il en sort du compost.
- **Nextflow** :
  - deux branches indépendantes qui tournent en même temps ;
  - `collect` ;
  - un process à deux entrées (le lot de boudins et la culture).
- **À l'écran** : la file des tuiles et la culture avancent côte à côte, puis se rejoignent. Le joueur voit que Nextflow n'attend pas la culture pour commencer à absorber.
- **Bidons** :
  - `compost` : « compost seulement » ;
  - `stock_boudins` : il doit rester **vide**, la règle d'une sortie qu'on ne veut plus.
- **À vérifier en l'écrivant** : le pipeline complet n'a pas encore tourné.

### E5 · Acte 5 · « La recette » (A)

- **Sur la carte** : le collègue de l'autre région (personnage de `02-univers.md`) n'obtient jamais les mêmes résultats. Il demande **la recette** de la culture. Le `main.nf` du joueur fait 120 lignes ; impossible de lui envoyer juste « la partie culture ».
- **Chaîne** : la même que E3, rangée autrement :
  - chaque process dans son fichier (`modules/culture.nf`, `modules/fix.nf`), inclus par `include` ;
  - la préparation devient un workflow nommé `CULTIVATE` :
    - `take:` le catalogue et la cible (ce qui entre) ;
    - `main:` les étapes ;
    - `emit:` la culture (ce qui sort).
- **Vérifié avec Nextflow 26.10.7** ([`valorisation/recette/`](valorisation/recette/main.nf)) :
  - le lint passe sur les 3 fichiers ;
  - la tâche porte le nom de la recette (`CULTIVATE:CULTURE`) ;
  - l'index `results/fixed.json` a ses 4 éléments.
- **Bidon** : `fixed`, identique à E3. Le résultat ne change pas, seule l'organisation change. Il faudra aussi une vérification qui constate l'emploi de `include` et d'un workflow nommé (à spécifier : `uses_operator` ne couvre que les opérateurs).

### E6 · Acte 5 · « Zéro émission » (O, optimiser)

- **Sur la carte** : toute la vallée, avec trois voies :
  - les machines : rapides et chères ; l'incinérateur émet ;
  - les agents : préparation lente, puis presque gratuits, sans résidu une fois la chaîne bouclée ;
  - un mélange des deux.
- **Le passage à l'échelle décide** :
  - sur 4 tuiles, les machines gagnent en durée ;
  - sur 40, une culture préparée une fois gagne en coût et en résidus.

  Le classement rejoue la solution sur des variantes cachées de tailles différentes (ADR 0008).
- **Nextflow** : tout l'acte réuni. C'est le niveau qui porte le nom du jeu.

## Workflows et modules dans le jeu

Oui, c'est central. La documentation de Nextflow consacre aux workflows et aux modules une grande partie de la composition de pipelines, et tout l'écosystème nf-core est fait de modules et de sous-workflows. Aujourd'hui, le curriculum ne leur donne que deux niveaux tardifs (5.3 et 5.4), sans problème de carte qui les rende nécessaires. Proposition :

1. **Le workflow d'entrée, dès l'acte 2.** Avec les bidons (ADR 0018), le joueur écrit `main:` et `publish:` très tôt. Il apprend sans effort que son pipeline est un workflow, avec ce qu'il fait (`main:`) et ce qu'il rend (`publish:`).
2. **Le workflow nommé est une recette.** `take:` donne les ingrédients, `main:` les étapes, `emit:` les produits ; le mot `emit` est dans le nom du jeu (ADR 0007). Il arrive quand le joueur a une recette à transmettre (E5), pas « pour faire propre ».
3. **À l'écran, un workflow nommé est un cadre** dans le flux, qui porte son nom, comme le vrai Nextflow préfixe ses tâches (`CULTIVATE:CULTURE`). Le cadre **se replie** en une seule grande station, avec ses entrées (`take`) et ses sorties (`emit`). Replier, c'est la leçon d'abstraction elle-même.
4. **Un module est une fiche de l'atelier**, dans un fichier de `modules/`.
   - **Le catalogue.** L'écran de campagne garde le catalogue des modules que le joueur a écrits. Des niveaux plus loin lui proposent de les inclure, comme on inclut un module nf-core. Le joueur se construit sa propre bibliothèque.
   - **Question ouverte** : un niveau ne peut pas dépendre d'un module mal écrit par le joueur. Il fournira sans doute une version de référence, que le joueur peut remplacer par la sienne.
5. **Les tests suivent** : l'acte 7 certifie déjà un workflow nommé (`CLEAN_ZONE`, niveau 7.4). Avec les recettes, le joueur certifie *sa* recette.

**Parcours proposé** :

| Niveau | Contenu |
| --- | --- |
| 3.x | E1 rejoint l'acte 3, à la place de « tester chaque station sur chaque terrain » |
| 4.x | E2 et E3 rejoignent l'acte 4, après la première station et le parallélisme |
| 5.1 | Enchaîner (existant) |
| 5.2 | E4, capturer puis éliminer |
| 5.3 | `params` (existant) |
| 5.4 | E5, la recette : modules et workflow nommé |
| 5.5 | E6, zéro émission |

## Ce que l'esquisse coûterait

- Un ADR sur les agents : la liste, la préparation, la capture, l'élimination, le stock, et un contrat de station à deux entrées (extension de l'ADR 0011).
- Le glossaire : agents, catalogue de l'atelier, matières capturées. Puis `packages/stations` : les agents comme commandes, avec leurs valeurs d'équilibrage.
- Le curriculum des actes 3 à 5.
- Les actes 6 et 7 restent tels quels : ils utilisent le séparateur, le digesteur et le filtre, qui ne changent pas.
- Le simulateur avait déjà besoin de `collect`, `first`, `flatten`, des process, des channels de valeur et des workflows nommés pour les actes 4 et 5. Rien de nouveau, sauf les stations à deux entrées.

## Questions pour décider

1. Les agents (préparer, appliquer, capturer, éliminer, stocker) donnent-ils ce que tu cherchais ?
2. Les machines restent-elles à côté des agents, ou les agents les remplacent-ils peu à peu au fil des actes ?
3. Le catalogue de modules sur l'écran de campagne : bonne idée, ou trop ambitieux pour le jalon 2 ?
