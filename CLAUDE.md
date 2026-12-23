# CLAUDE.md — instructions pour les sessions Claude Code

Ce fichier est lu au début de chaque session. Il dit ce qu'est le projet, où sont les sources de vérité, et les règles à respecter.

## Le projet

Zero Emit est un jeu open source pour apprendre Nextflow en dépolluant une carte découpée en tuiles. Il reprend la formule de Gitvana (niveaux courts, vrai code, retour immédiat) sans rien en copier, et ajoute une compétition entre joueurs.
Il couvre : les bases de Groovy utiles à Nextflow, les channels, les opérateurs, les process, la composition de pipelines, le vrai Nextflow en local, les conteneurs, les tests nf-test, l'exécution HPC (SLURM) et l'exécution cloud.
Il ne demande aucune connaissance en biologie : il s'adresse à tous ceux qui veulent apprendre l'orchestration de workflows.

L'univers est décidé (ADR 0006, `docs/02-univers.md`) : chaque concept Nextflow arrive pour résoudre un problème que le joueur rencontre sur la carte. Le nom joue sur « zéro émission » et le mot-clé `emit:` (ADR 0007).

Architecture hybride (détails dans `docs/03-architecture.md`) :

- **Mode navigateur** : un simulateur TypeScript d'un sous-ensemble de la syntaxe stricte de Nextflow, plus un ordonnanceur simulé pour les actes HPC et cloud.
- **Mode local** : une CLI (`zeroemit`) qui lance le vrai Nextflow et nf-test sur des exercices, façon rustlings.
- **Un seul format de niveau** (YAML) lu par les deux modes et par l'intégration continue.
- **Test de conformité** : chaque solution de référence est jouée dans le simulateur et dans le vrai Nextflow ; une différence bloque la fusion.
- **Classement sans serveur** (ADR 0008, `docs/11-classement.md`) : une GitHub Action rejoue les solutions soumises sur des variantes cachées des cartes et publie le classement sur GitHub Pages.

## Sources de vérité

1. `docs/` : la conception. En cas de doute, la doc l'emporte sur l'intuition. Si la doc est fausse ou incomplète, la corriger dans la même PR que le code, et le signaler dans `docs/STATUS.md`.
2. `docs/adr/` : les décisions. Une décision structurante nouvelle = un nouvel ADR (gabarit dans `docs/adr/README.md`).
3. `docs/STATUS.md` : où on en est. À lire en début de session, à mettre à jour en fin de session.
4. La documentation officielle de Nextflow (liens dans `docs/sources.md`) pour tout comportement du langage.
5. `PRODUCT.md` : le contexte produit (joueurs, but, positionnement, engagements de marque, accessibilité). À lire avant tout travail d'interface ; le mettre à jour quand un de ces faits change.

## Début de session

1. Lire ce fichier, puis `docs/STATUS.md`, puis le document du jalon en cours (`docs/09-roadmap.md`).
2. Vérifier l'état du dépôt (`git status`, branche courante, tests).
3. Annoncer en une phrase ce que la session va faire avant de coder.

## Fin de session

1. Tests verts (unitaires + conformité si concernée).
2. Mettre à jour `docs/STATUS.md` : ce qui a été fait, ce qui reste, les questions ouvertes, les pièges rencontrés.
3. Si une décision a été prise : ADR.

## Coordination et frontières

Lire aussi `AGENTS.md` pour le protocole intersessions GitHub et l'ADR 0022, accepté (frontières et indépendance de l'univers, #53) ; la trace v2 suit l'ADR 0023, accepté. Exécuter `pnpm architecture:check` après toute modification des dépendances. Les travaux graphiques et la validation sémantique restent coordonnés par les issues/PR dédiées.

## Règles non négociables

### Propriété intellectuelle

- **Ne jamais copier Gitvana** : ni code, ni textes, ni graphismes, ni sons, ni univers (monastère, moines, chat juge, noms d'actes, chemin de montagne, évolution du personnage). Gitvana est sous licence MIT, mais on revendique une inspiration de mécaniques, pas une reprise. Détails et liste blanche dans `docs/01-inspirations.md`.
- **Ne rien copier de Terra Nil** : même thème (restaurer une terre polluée). La parcelle se dessine en blocs isométriques illustrés en haute définition, décor compris (ADR 0021, ADR 0025), mais rien de Terra Nil : ni ses images, ni un paysage peint continu ou qui reverdit, ni son interface, ni ses machines posées sur le terrain, ni sa mécanique (biomes à débloquer, animaux à réintroduire, recyclage des bâtiments). Pas d'animal mascotte ni de personnage sur la carte.
- **Ne jamais recopier le texte de la formation officielle Nextflow** (training.nextflow.io, licence CC BY-NC-SA, incompatible avec notre licence de contenu). On peut y renvoyer par lien.
- **Rien de propre à une organisation** dans ce dépôt : pas de code, pas de conventions internes, pas de données d'entreprise. Les packs privés (par exemple le template de pipeline d'une équipe) vivent dans leur propre dépôt et se chargent avec `--pack`.
- Données des niveaux : toujours synthétiques et minuscules (des relevés JSON de tuiles, des CSV de quelques lignes). Pas de données biologiques dans le jeu principal.

### Nextflow

- **Cible : syntaxe stricte** (parser v2), par défaut depuis Nextflow 26.04. Version épinglée dans `.nextflow-version` (26.10.7), installée par le devcontainer.
- **Tout extrait Nextflow** (code de départ, solution, exemple de doc) doit passer `nextflow lint` avec la version épinglée : aucune erreur ; aucun avertissement sauf, dans un code de départ, ceux dus au code inachevé. L'intégration continue le vérifie.
- **Lancer le vrai Nextflow depuis une session Claude Code** : toujours avec `NXF_AGENT_MODE=false`, sinon la sortie change de format (voir `docs/07-format-niveau.md`).
- Pas de `it` implicite dans les closures (déprécié) : toujours des paramètres explicites `{ row -> ... }`.
- Pas de `for`/`while`, pas de `switch`, pas de classes, pas d'`import` : ils n'existent pas en syntaxe stricte. Le jeu enseigne `each`, `collect`, `findAll`, `inject`, if/else.
- `channel.of` (minuscule), pas `Channel.of` (déprécié).
- **Ne jamais inventer un comportement de Nextflow.** Avant d'implémenter un opérateur ou une sémantique dans le simulateur : lire la page officielle, puis écrire un test de conformité qui le vérifie contre le vrai Nextflow. Si on ne peut pas vérifier, le simulateur refuse la construction avec un message clair plutôt que de deviner.

### Code

- TypeScript strict partout, monorepo pnpm (voir `docs/08-stack-licences.md`).
- Le simulateur (`packages/sim`) n'a aucune dépendance au DOM : il tourne aussi dans Node (CLI, tests).
- **Langue** : les échanges avec l'utilisateur (réponses, questions, résumés) sont en français. Seuls le code, les identifiants, les commentaires et les messages de commit sont en anglais. Documentation de conception en français. Textes du jeu en français et en anglais (champs `fr`/`en`).
- Tests : vitest. Toute fonctionnalité du simulateur arrive avec ses tests unitaires et, si elle touche la sémantique Nextflow, un cas de conformité.
- Le hasard (ordre de fin des tâches, interruptions spot) passe toujours par un générateur à graine : un lancement doit être reproductible.
- Petites PR, une par sujet, liées au jalon en cours.

### Interface

- **Toute interface du jeu se conçoit avec le skill `impeccable`** (`/impeccable`, qui lit `PRODUCT.md` et, une fois écrit, `DESIGN.md`), quelle que soit sa plateforme. Commencer par `/impeccable shape` sur l'écran à construire, avant d'écrire le code ; finir par `/impeccable audit` et `/impeccable polish`.
- Accessibilité visée : WCAG 2.2 AA ; la couleur n'est jamais la seule information (voir `PRODUCT.md`).

### Contenu et narration

- **Univers** : suivre `docs/02-univers.md` (carte en tuiles, polluants, stations, passage à l'échelle, fil rouge de la source). Chaque niveau part d'un **problème visible sur la carte** ; le concept Nextflow en est la solution. Ton : plein d'espoir, un peu d'humour, jamais moralisateur.
- Les noms des polluants, stations et lieux viennent du glossaire de `docs/02-univers.md` ; on y ajoute les nouveaux termes plutôt que d'en inventer au fil des niveaux.
- Un niveau = un seul objectif, vérifié automatiquement. Trois indices progressifs. Jamais la solution d'emblée.
- Les messages d'erreur du simulateur reprennent la forme de ceux du vrai Nextflow, suivis d'une phrase d'explication pédagogique.

## Protocole de coordination GitHub

Plusieurs sessions indépendantes (Claude Code, ChatGPT) travaillent sur ce dépôt. GitHub est la source de vérité pour la coordination : utiliser directement GitHub CLI (`gh`) pour consulter, créer et mettre à jour les issues, les PR, les commentaires et les résultats de CI. Ce protocole complète les règles de ce fichier sans les remplacer.

Avant chaque chantier :

- consulter les issues et PR ouvertes, avec leurs commentaires ;
- actualiser les références avec `git fetch origin`, puis comparer la branche de travail à sa branche distante. Si elle est uniquement en retard, la mettre à jour par avance rapide quand les changements locaux sont préservés ;
- identifier ou créer l'issue du chantier, et y annoncer le périmètre pris en charge ;
- créer une branche dédiée, sans intervenir sur les branches actives d'une autre session.

Pendant le développement :

- dès qu’un lot cohérent est vérifié et commité, le pousser sur la branche de travail correspondante d’`origin` et vérifier que les deux SHA coïncident. Le propriétaire autorise cette synchronisation au fil de l’eau, sans attendre la fin de session. Au premier push, établir le suivi avec `git push -u origin HEAD` ;
- en cas de divergence ou de rejet, récupérer les références, préserver les deux historiques et signaler le blocage. Ne pas forcer le push. Cette autorisation exclut les branches d’autres sessions, les fusions, les tags et les déploiements ;
- relier chaque PR à son issue ;
- documenter les décisions architecturales importantes (nouvel ADR dans `docs/adr/`) ;
- consulter les résultats de CI et corriger les erreurs ;
- signaler les dépendances entre PR et les blocages éventuels ;
- ne pas modifier le périmètre d'une autre session sans coordination explicite, écrite sur l'issue ou la PR concernée.

En fin de chantier :

- publier un commentaire structuré dans l'issue et dans la PR : modifications, SHA, tests exécutés, résultats, limites, prochaine action ;
- mettre à jour la documentation de suivi (`docs/STATUS.md`) ;
- ne fermer une issue que lorsque ses critères d'acceptation sont satisfaits ;
- ne fusionner aucune PR sans l'accord explicite du propriétaire du dépôt.

Les comptes rendus sont publiés sur GitHub : ne jamais demander à l'utilisateur de transmettre un compte rendu à une autre session.

## Commandes

pnpm 12 (épinglé par `packageManager`). Sans pnpm installé : `npx pnpm@12.26.0 <commande>`. Node 24, épinglé dans `.nvmrc` et `engines` (`nvm use`).

```bash
pnpm install
pnpm typecheck           # tsc -b sur les paquets + vérification des tests
pnpm test                # tests unitaires de tous les paquets (vitest), dont la validation de tous les niveaux
pnpm schema:write        # régénère schemas/level.schema.json après une modification de packages/levels/src/schema.ts
pnpm parser:generate     # régénère l'analyseur (packages/sim/src/parser/generated) depuis packages/sim/grammar
pnpm --filter @zeroemit/sim dsl:extract   # régénère les noms prédéfinis de Nextflow (montée de version)
node packages/cli/dist/main.js doctor   # CLI du mode local (après pnpm build)
node packages/cli/dist/main.js watch --once   # un cycle lint, run, checks, nf-test dans un dossier d'exercice
node packages/cli/dist/main.js --pack <dossier> list   # exercices locaux du jeu et d'un pack
pnpm levels:check-local  # niveaux locaux avec le vrai Nextflow et nf-test (NEXTFLOW, NF_TEST si hors du PATH)
pnpm conformance:record  # lance le vrai Nextflow sur conformance/cases et les niveaux, écrit conformance/runs.json
pnpm conformance:record cases/join-basic  # n'enregistre que ce cas (fusionné dans runs.json)
```

La comparaison simulateur contre sorties enregistrées fait partie de `pnpm test` (`packages/sim/src/conformance.test.ts`, 20 graines par cas). Un cas dont la première ligne de `main.nf` est `// conformance: unordered` est comparé sans tenir compte de l'ordre des lignes.

Prévu, pas encore disponible :

```bash
pnpm conformance         # enregistrement en CI (devcontainer avec Nextflow), conteneurs et stations compris
pnpm --filter game dev   # jeu navigateur en local
pnpm lint:levels         # schéma + nextflow lint sur tous les niveaux
```

## Ce qu'il ne faut pas faire

- Ajouter un backend qui exécute le code des joueurs : hors périmètre (coût, sécurité). Le mode navigateur est 100 % statique.
- Élargir le simulateur sans cas de conformité : il couvre tout ce qu'un débutant peut écrire en suivant la documentation (ADR 0027), mais chaque construction ajoutée est vérifiée contre le vrai Nextflow ; tant qu'elle ne l'est pas, il la refuse avec un message qui guide.
- Écrire des niveaux avant que le format YAML et son schéma soient figés (jalon 0).
- Mettre de vraies données (biologiques, environnementales, personnelles) ou des identifiants réels dans les niveaux.
- Ajouter un classement qui ferait confiance au score envoyé par le joueur : un score n'est valable que s'il a été recalculé par la GitHub Action.
