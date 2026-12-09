# Esquisse — La valorisation : récupérer, stocker, combiner, éliminer

> **Statut : esquisse, rien n'est décidé.** On veut savoir si l'univers actuel (ADR 0006) peut porter des chaînes de fabrication en plusieurs étapes, ou s'il faut changer de métaphore. Si l'esquisse convainc, elle deviendra un ADR et des changements au glossaire (`02-univers.md`) et au curriculum (`06-curriculum.md`).
>
> Les pipelines du dossier [`valorisation/`](valorisation/) passent `nextflow lint` et ont tourné avec Nextflow 26.10.7. Leurs scripts (`cat`, `echo`) remplacent les stations, qui n'existent pas encore.

## L'idée

Aujourd'hui, ce qu'une station retire devient un **résidu**, à traiter à son tour (ADR 0011). On ne fabrique rien. Or les vrais pipelines Nextflow fabriquent constamment des produits intermédiaires : un index construit une fois puis lu par chaque échantillon, des résultats regroupés puis combinés.

**La valorisation** : ce qu'on récupère n'est plus seulement un déchet, c'est une **matière**. L'atelier combine des matières pour fabriquer des **agents**. Certaines stations ne marchent qu'avec un agent. On combine donc des matières récupérées, jamais des pollutions entre elles. Le ton reste celui du jeu : rien ne se perd.

## Termes proposés (à ajouter au glossaire si l'esquisse est retenue)

| Identifiant | Nom affiché | Genre | D'où ça vient | À quoi ça sert |
| --- | --- | --- | --- | --- |
| `sludge` | Boues | Matière (existe déjà comme résidu) | Séparateur | Fabriquer du liant |
| `stored_metals` | Métaux récupérés | Matière (existe déjà comme résidu) | Extracteur | Fabriquer un catalyseur |
| `catalyst` | Catalyseur | Agent | Forge, à partir de métaux récupérés | Le réacteur en a besoin |
| `binder` | Liant | Agent | Four, à partir de boues | La scelleuse en a besoin |
| `sealed` | Bloc scellé | Stock final | Scelleuse : liant + métaux | Se stocke sans risque |

| Station proposée | Entrées | Sortie | Rôle |
| --- | --- | --- | --- |
| `forge` (Forge) | Des métaux récupérés (plusieurs fichiers) | Un catalyseur | Fabrique un agent |
| `kiln` (Four) | Les boues d'une zone | Un liant | Fabrique un agent |
| `reactor` (Réacteur) | Un relevé **et** un catalyseur | Un relevé traité | Élimine les polluants éternels sans émission, ce que seul l'incinérateur faisait |
| `sealer` (Scelleuse) | Le liant et les métaux d'une zone | Un bloc scellé | Met en stock |

Les nouvelles stations prennent **plusieurs entrées**. Le contrat actuel (`station <id> --in … --out …`, ADR 0011) n'en prend qu'une : il faudra l'étendre, par un ADR.

## Six esquisses de niveaux

### E1 · Acte 4 · « Rien ne se perd » (A)

- **Sur la carte** : le séparateur laisse des boues. Jusqu'ici, elles partaient au digesteur. La coordinatrice demande de les **garder** : l'atelier en aura besoin.
- **Chaîne** : `SEPARATE` émet `treated` et `sludge`. On publie les deux.
- **Nextflow** : sorties nommées (`emit:`), puis `publish:`. C'est le premier niveau où une sortie de process va dans un bidon.
- **Bidons** :
  - `treated` (« hydrocarbures ≤ 10 ») ;
  - `stock_boues` (« boues seulement », `tiles` : toutes les tuiles à hydrocarbures).
- **Ce qui casse** : publier `SEPARATE.out.treated` dans le stock. Le bidon refuse ces jetons, qui contiennent encore des hydrocarbures.

### E2 · Acte 5 · « Un catalyseur pour toute la zone » (A)

- **Sur la carte** : la zone K a des polluants éternels. L'incinérateur s'en charge, mais il coûte cher et émet. Le réacteur, lui, n'émet rien, à condition d'avoir un catalyseur, et le catalyseur se fabrique avec les métaux de la zone elle-même.
- **Chaîne** : `EXTRACT` sur chaque tuile, puis **tous** les métaux récupérés vont à **une** forge, puis le catalyseur est appliqué à chaque tuile par `REACT`.
- **Nextflow** :
  - `collect()` réunit les métaux en une seule entrée ;
  - le process qui la reçoit ne tourne qu'une fois, et sa sortie se lit autant de fois qu'il le faut, par chaque tâche de `REACT`.

  C'est le motif « construire l'index une fois, l'utiliser pour chaque échantillon » des vrais pipelines. Pipeline vérifié : [`valorisation/catalyseur.nf`](valorisation/catalyseur.nf).
- **Vérifié avec Nextflow 26.10.7** : 5 tâches `EXTRACT`, **1** tâche `FORGE`, 5 tâches `REACT`.
- **À l'écran** : un seul jeton de catalyseur sort de la forge, sur une ligne crème (un channel de valeur, ADR 0015). Il reste en place, et chaque poste du réacteur vient le lire.
- **Bidon** : `treated` (« sans polluants éternels », `tiles` : K01 à K05).

### E3 · Acte 5 · « Trois tuiles sur cinq » (R, réparer)

- **Sur la carte** : le code de départ oublie `collect()` et ne fabrique de catalyseur que pour les tuiles qui ont des métaux. Le pipeline réussit, mais deux tuiles ne sont pas traitées.
- **Vérifié avec Nextflow 26.10.7** ([`valorisation/trois-sur-cinq.nf`](valorisation/trois-sur-cinq.nf)) :
  - 3 forges, 3 catalyseurs, donc 3 tâches `REACT` seulement, sans erreur ;
  - les tuiles traitées changent d'un lancement à l'autre (K02, K04, K05 lors d'un essai) ;
  - même quand il y a autant de catalyseurs que de tuiles, chaque tuile reçoit le catalyseur d'une autre, au hasard de l'ordre d'arrivée.
- **À l'écran** : 3 jetons de catalyseur sur une ligne pleine (un channel de file). Chacun est **consommé** par une tâche, et les deux dernières tuiles attendent devant le réacteur un catalyseur qui ne viendra jamais. Le bidon `treated` échoue : « il manque K01 et K03 ».
- **Ce que le joueur apprend** : la différence entre un channel de file et un channel de valeur. Le jeu la **montre** au lieu de l'expliquer. C'est l'un des pièges les plus fréquents de Nextflow.

### E4 · Acte 5 · « Sceller par zone » (A)

- **Sur la carte** : deux zones, L et M. Pour stocker les métaux sans risque, il faut les sceller avec un liant, et **le liant d'une zone ne va qu'avec les métaux de la même zone**.
- **Chaîne** :
  - les boues, regroupées par zone, vont au four, qui donne un liant par zone ;
  - les métaux, regroupés par zone, attendent leur liant ;
  - la scelleuse reçoit un bloc par zone.
- **Nextflow** : `groupTuple` par zone, puis `join` entre **deux sorties de process** sur la clé de zone. On combine des produits intermédiaires.
- **Bidon** : `depot`, avec la règle de combinaison « liant + métaux seulement » et un bloc par zone. Un mauvais `join` (sur la tuile au lieu de la zone, ou sans regroupement) donne des blocs refusés ou un bidon vide.
- **À vérifier en l'écrivant** : `groupTuple` puis `join` sur des sorties de process. Le principe est sûr, mais on n'a pas encore fait tourner ce pipeline.

### E5 · Acte 5 · « La recette de l'atelier » (A)

- **Sur la carte** : le collègue de l'autre région (personnage de `02-univers.md`) n'obtient jamais les mêmes résultats et demande **la recette** du catalyseur. Le `main.nf` du joueur fait 120 lignes ; impossible de lui envoyer juste « la partie forge ».
- **Chaîne** : la même que E2, rangée autrement :
  - chaque station dans son fichier (`modules/forge.nf`…), incluse par `include` ;
  - la fabrication du catalyseur devient un workflow nommé `MAKE_CATALYST` :
    - `take:` les relevés (ce qui entre) ;
    - `main:` les étapes ;
    - `emit:` le catalyseur (ce qui sort).
- **Nextflow** : modules et workflows nommés. Pipeline vérifié : [`valorisation/recette/`](valorisation/recette/main.nf).
- **Vérifié avec Nextflow 26.10.7** :
  - le lint passe sur les 4 fichiers ;
  - les tâches portent le nom de la recette (`MAKE_CATALYST:EXTRACT`, `MAKE_CATALYST:FORGE`) ;
  - l'index `results/treated.json` a ses 5 éléments.
- **Bidons** : les mêmes qu'en E2. Le résultat ne change pas, seule l'organisation change, et c'est ce qu'on vérifie : `treated` identique, et une vérification qui constate l'emploi de `include` et d'un workflow nommé (à spécifier : `uses_operator` ne couvre que les opérateurs).

### E6 · Acte 5 · « Zéro émission » (O, optimiser)

- **Sur la carte** : toute la vallée. Deux voies pour les polluants éternels :
  - l'incinérateur : rapide, cher, et il émet ;
  - la chaîne de l'atelier : il faut d'abord fabriquer, mais ensuite elle ne coûte presque rien et ne laisse aucun résidu.
- **Le passage à l'échelle décide** : sur 4 tuiles, l'incinérateur gagne en durée. Sur 40, la chaîne gagne en coût et en résidus, parce que le catalyseur est fabriqué une fois pour toutes. Le classement rejoue la solution sur des variantes cachées de tailles différentes (ADR 0008).
- **Nextflow** : tout l'acte réuni. C'est le niveau qui porte le nom du jeu.

## Workflows et modules dans le jeu

Oui, c'est central. La documentation de Nextflow consacre aux workflows et aux modules une grande partie de la composition de pipelines, et tout l'écosystème nf-core est fait de modules et de sous-workflows. Aujourd'hui, le curriculum ne leur donne que deux niveaux tardifs (5.3 et 5.4), sans problème de carte qui les rende nécessaires. Proposition :

1. **Le workflow d'entrée, dès l'acte 2.** Avec les bidons (ADR 0018), le joueur écrit `main:` et `publish:` très tôt. Il apprend sans effort que son pipeline est un workflow, avec ce qu'il fait (`main:`) et ce qu'il rend (`publish:`).
2. **Le workflow nommé est une recette.** `take:` donne les ingrédients, `main:` les étapes, `emit:` les produits ; le mot `emit` est dans le nom du jeu (ADR 0007). Il arrive quand le joueur a une recette à transmettre (E5), pas « pour faire propre ».
3. **À l'écran, un workflow nommé est un cadre** dans le flux, qui porte son nom, comme le vrai Nextflow préfixe ses tâches (`MAKE_CATALYST:FORGE`). Le cadre **se replie** en une seule grande station, avec ses entrées (`take`) et ses sorties (`emit`). Replier, c'est la leçon d'abstraction elle-même.
4. **Un module est une fiche de l'atelier**, dans un fichier de `modules/`.
   - **Le catalogue.** L'écran de campagne garde le catalogue des modules que le joueur a écrits. Des niveaux plus loin lui proposent de les inclure, comme on inclut un module nf-core. Le joueur se construit sa propre bibliothèque.
   - **Question ouverte** : un niveau ne peut pas dépendre d'un module mal écrit par le joueur. Il fournira sans doute une version de référence, que le joueur peut remplacer par la sienne.
5. **Les tests suivent** : l'acte 7 certifie déjà un workflow nommé (`CLEAN_ZONE`, niveau 7.4). Avec les recettes, le joueur certifie *sa* recette.

**Acte 5 proposé** (environ 7 niveaux au lieu de 5) :

| Niveau | Contenu |
| --- | --- |
| 5.1 | Enchaîner (existant) |
| 5.2 | E2, le catalyseur et le channel de valeur |
| 5.3 | E3, trois tuiles sur cinq |
| 5.4 | E4, sceller par zone |
| 5.5 | `params` (existant) |
| 5.6 | E5, la recette : modules et workflow nommé |
| 5.7 | E6, zéro émission |

E1 rejoint l'acte 4.

## Ce que l'esquisse coûterait

- Un ADR sur la valorisation : matières, agents, nouvelles stations, et un contrat de station à plusieurs entrées (extension de l'ADR 0011).
- Le glossaire et `packages/stations` : quatre stations, valeurs d'équilibrage.
- Le curriculum de l'acte 5, et un niveau de l'acte 4.
- Les actes 6 et 7 restent tels quels : ils utilisent le séparateur, le digesteur et le filtre, qui ne changent pas.
- Le simulateur avait déjà besoin de `collect`, des process, des channels de valeur et des workflows nommés pour l'acte 5. Rien de nouveau, sauf les stations à plusieurs entrées.

## Questions pour décider

1. Ces chaînes (fabriquer, stocker, combiner, éliminer) donnent-elles ce que tu cherchais ? Sinon, qu'est-ce qui manque ?
2. Faut-il une ou deux matières de plus, pour avoir plus de combinaisons ? Par exemple les microplastiques captés par le tamis, ou les filtres saturés.
3. Le catalogue de modules sur l'écran de campagne : bonne idée, ou trop ambitieux pour le jalon 2 ?
