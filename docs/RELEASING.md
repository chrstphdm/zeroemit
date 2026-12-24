# Livrer une version de Zero Emit

Ce document décrit comment une version de Zero Emit est numérotée, préparée, vérifiée, fabriquée, distribuée et retirée. La décision qui le fonde est l'[ADR 0030](adr/0030-versions-et-livraison.md). Toutes les sessions (Claude, ChatGPT, Codex) le suivent ; `AGENTS.md` y renvoie.

Règle générale : **aucune fusion, aucun tag, aucune release, aucun déploiement sans l'accord explicite du propriétaire**. Les automatismes préparent ; une personne décide.

## 1. Une seule version

- Zero Emit a **un seul numéro de version applicatif** : le champ `version` du `package.json` racine. Les paquets internes (`@zeroemit/sim`, `levels`, `game`…) sont privés, ne sont pas publiés et restent en `0.0.0` : ils n'ont pas de release propre.
- Release Please tient ce numéro (`.release-please-manifest.json`) et écrit `CHANGELOG.md`. On ne modifie jamais la version à la main.
- Le jeu lit cette version au moment de la construction (`packages/game/vite.config.ts`). Avec elle, il reçoit le commit d'origine et écrit `build-info.json` dans `dist/`. La version n'est écrite nulle part ailleurs.
- Le numéro suit [SemVer 2.0](https://semver.org/lang/fr/). Les tags s'écrivent `v<version>` (`v0.1.0-beta.1`).

## 2. Préversions : beta, puis RC, puis stable

| Étape | Version | Réglage dans `release-please-config.json` (paquet `"."`) |
|---|---|---|
| Première bêta | `0.1.0-beta.1` | `"prerelease": true`, `"prerelease-type": "beta"`, `"versioning": "prerelease"`, `"release-as": "0.1.0-beta.1"` |
| Bêtas suivantes | `0.1.0-beta.2`, `-beta.3`… | les mêmes réglages, **sans** `release-as` (à retirer juste après la sortie de `beta.1`) |
| Release candidate | `0.1.0-rc.1`, `-rc.2`… | `"prerelease-type": "rc"`, et `"release-as": "0.1.0-rc.1"` pour la première, puis rien |
| Stable | `0.1.0` | `"prerelease": false`, `"release-as": "0.1.0"` le temps d'une release, puis rien |
| Corrections de la stable | `0.1.1`… | `"versioning": "default"` |

Chaque changement de ces réglages est une PR `chore(release): …` sur la branche de release, relue et fusionnée avec l'accord du propriétaire.

## 3. Branches

- **`main`** : le développement continue (simulateur, contenu). Rien n'y est publié comme release.
- **`release/0.1`** : la ligne de la version 0.1. Elle part de la référence fonctionnelle de la bêta, `40e72eaba92136028ea190c0950ba5c694c72d69` (issue #97). Elle ne reçoit que ce qui est nécessaire à la 0.1 :
  - l'outillage de release, c'est-à-dire cette PR reprise par cherry-pick ;
  - l'intégration graphique (BiomeRenderer, FlowRenderer, pack graphique), apportée par ChatGPT sous forme de PR ciblant `release/0.1` ;
  - les corrections indispensables (`fix:`), d'abord fusionnées sur `main` puis reprises par cherry-pick (`git cherry-pick -x`) dans une PR vers `release/0.1`.
- Une nouveauté de `main` n'entre jamais automatiquement dans `release/0.1`. Une ligne 0.2 partira plus tard de `main` (`release/0.2`).
- Rien n'est réécrit : pas de force-push, pas de rebase de branche partagée. Le ruleset de `main` (PR, checks `test` et `real-nextflow`) doit être **étendu à `release/**`** avant le premier usage de la branche (réglage du dépôt, par le propriétaire).

## 4. Conventional Commits

Release Please lit les **sujets des commits** fusionnés : chaque commit d'une PR suit `type(portée optionnelle): description`, en anglais.

| Type | Usage | Dans le CHANGELOG |
|---|---|---|
| `feat` | fonctionnalité visible : jeu, simulateur, niveau, CLI | Features (version mineure, ou prochaine préversion) |
| `fix` | correction d'un comportement | Bug Fixes |
| `perf` | performance sans changement de comportement | Performance |
| `docs` | documentation, ADR | masqué |
| `refactor` | restructuration sans changement de comportement | masqué |
| `test` | tests, cas de conformité | masqué |
| `build` | construction, dépendances, toolchain | masqué |
| `ci` | workflows GitHub Actions | masqué |
| `chore` | entretien, réglages de release | masqué |
| `revert` | annulation d'un commit | Reverts |

- Un changement incompatible s'écrit `feat!:` ou porte un pied `BREAKING CHANGE:` ; avant 1.0, il ne force pas une version majeure.
- Les anciens types `content` et `schema` ne sont plus employés : `feat(levels):` ou `fix(levels):` pour le contenu, `feat(schema):` pour le format.
- Le workflow `pr-conventions.yml` vérifie le titre de la PR et les sujets de ses commits, sans les commits de fusion. Il ne lit aucun secret et n'écrit rien.
- L'historique existant n'est pas réécrit. Les quelques sujets non conformes du passé sont ignorés par Release Please, et `bootstrap-sha` fait partir le premier CHANGELOG de la référence bêta.

## 5. Fonctionnement de Release Please

1. Une PR est fusionnée sur `release/0.1`. Le workflow `release-please.yml` (déclenché par un push sur `release/**`) ouvre ou met à jour la **release PR**. Elle contient la nouvelle version (`package.json`, manifeste) et l'entrée du `CHANGELOG.md`.
2. La release PR passe la CI comme toute PR (voir le point 8 sur le token), puis est relue.
3. **Avec l'accord du propriétaire**, elle est fusionnée. Release Please crée alors le tag `v<version>` et la GitHub Release, marquée prerelease pour une bêta ou une RC.
4. Dans le même run, `release-artifacts.yml` reconstruit le tag derrière les contrôles qualité, puis fabrique les artefacts (point 7).

Une GitHub Release sur ce dépôt **public** est publique : elle ne contient que les notes de version. Le jeu n'y est pas attaché.

## 6. Contrôles qualité d'une release

Ce sont ceux de la CI (`ci.yml`), réutilisée telle quelle par `release-artifacts.yml` sur le tag lui-même :

| Contrôle | Où |
|---|---|
| Installation reproductible | `pnpm install --frozen-lockfile` (pnpm épinglé par `packageManager`, Node par `.nvmrc`) |
| Frontières d'architecture | `pnpm architecture:check` |
| Analyseur généré à jour | `pnpm parser:generate` + `git diff --exit-code` |
| Schéma des niveaux à jour | `pnpm schema:write` + `git diff --exit-code` |
| Types | `pnpm typecheck` |
| Tests unitaires, validation de tous les niveaux, conformité simulateur contre sorties enregistrées | `pnpm test` |
| Jeu : svelte-check et compilation Vite | job `test` |
| Niveaux locaux et sorties enregistrées avec le vrai Nextflow et nf-test | job `real-nextflow` |
| Contrats inter-dépôts | `biomerenderer-contract.yml`, `process-path.yml` sur les PR concernées, et contrats de l'intégration graphique (ChatGPT, #97) |
| Recette navigateur de la candidate intégrée | manuelle, consignée sur l'issue de la release : Chrome, actes 1 à 4, clavier, mouvement réduit, console, indices |

Aucun contrôle n'est dupliqué : la release appelle la CI.

## 7. Artefacts

`node scripts/release/build-artifacts.mjs` (après `pnpm build`, ou `pnpm release:artifacts`) écrit dans `release-out/` :

| Fichier | Contenu |
|---|---|
| `zeroemit-<v>.zip` | le jeu statique (`packages/game/dist`) |
| `zeroemit-<v>.manifest.json` | version, commit du jeu, composants (BiomeRenderer, FlowRenderer, pack graphique, lus dans `release/components.json`), Node, pnpm, empreinte du lockfile, run CI et contrôles passés, empreinte de chaque artefact |
| `zeroemit-<v>.cdx.json` | SBOM CycloneDX du jeu et de ses dépendances (`pnpm sbom`) |
| `zeroemit-<v>.licenses.json` | licences des dépendances de production (`pnpm licenses`) |
| `SHA256SUMS` | sommes SHA-256 de tous les fichiers ci-dessus |

Garanties :

- **Reproductible** : aucune heure de construction n'est enregistrée. Les dates du ZIP sont celles du commit (`SOURCE_DATE_EPOCH`), les entrées sont triées, les droits normalisés. Le même commit, avec le même lockfile et la même toolchain, donne le même ZIP, octet pour octet.
- **Cohérent** : le script refuse un arbre de travail modifié, et refuse un `dist/` construit depuis un autre commit ou une autre version (`build-info.json`).
- **Composants** : `release/components.json` est rempli par l'intégration graphique avec les SHA retenus. Une valeur `null` signifie que le composant n'est pas dans la construction. La vérification des licences du bundle complet, moteurs et pack graphique compris, relève de ChatGPT.

Le workflow publie le manifeste, les sommes, le SBOM et les licences comme artefact de run (90 jours). Il ne garde le ZIP du jeu que sur demande (`keep_bundle`), pour 3 jours. Sur un dépôt public, un artefact de run peut être téléchargé par tout utilisateur GitHub connecté : ce n'est pas un canal privé.

## 8. Sécurité de GitHub Actions

- **Moindre privilège** :
  - chaque workflow déclare `permissions` ;
  - par défaut, `contents: read` ;
  - `release-please.yml` part de `{}` et n'accorde `contents`, `pull-requests` et `issues: write` qu'à son seul job.
- **Épinglage** : toutes les actions sont référencées par SHA de commit, avec la version en commentaire. Une mise à jour d'action est une PR `ci:` qui change le SHA après vérification du tag d'origine.
- **PR non fiables** :
  - aucun workflow ne s'exécute sur `pull_request_target` ;
  - les workflows de PR n'ont accès à aucun secret ;
  - `pr-conventions.yml` lit le titre par une variable d'environnement, jamais par interpolation dans le script.
- **Événements créés par `GITHUB_TOKEN`** : ils ne déclenchent aucun workflow. Une release PR ouverte avec `GITHUB_TOKEN` n'a donc pas de CI, et le ruleset bloquerait sa fusion. Recommandation : une **GitHub App** dédiée, installée sur ce seul dépôt, avec les permissions `contents`, `pull-requests` et `issues` en écriture. Son identifiant va dans la variable `RELEASE_APP_CLIENT_ID`, sa clé dans le secret `RELEASE_APP_PRIVATE_KEY`. Le workflow l'utilise si elle existe, sinon il revient à `GITHUB_TOKEN`. Dans ce cas, la CI de la release PR se lance en fermant puis rouvrant la PR, ou par un commit vide d'une personne. Pas de PAT classique ; à défaut d'App, un PAT *fine-grained* limité à ce dépôt et à ces trois permissions, avec une date d'expiration.
- **Protections** : rien ne les contourne. La release PR suit le ruleset comme les autres, et aucun acteur de contournement n'est ajouté pour l'automatisation.

## 9. Distribution privée de la bêta

Le dépôt est **public**. Les canaux suivants ne sont donc **pas** privés :
- une GitHub Release, même marquée prerelease ;
- un artefact de run ;
- GitHub Pages, que `pages.yml` publie depuis `main` ;
- une URL non référencée.

Les canaux possibles, **à choisir par le propriétaire** (ADR 0030, question ouverte) :

| Canal | Contrôle d'accès | Pour les testeurs | Retour arrière |
|---|---|---|---|
| Hébergement statique derrière une authentification (par exemple Cloudflare Pages + Cloudflare Access, liste d'adresses e-mail) | réel, par identité | une URL, un code reçu par e-mail | redéployer le ZIP précédent (les déploiements sont conservés) |
| Dépôt GitHub **privé** dédié aux bêtas, testeurs invités en lecture, ZIP attaché à ses releases | réel, par compte GitHub | télécharger le ZIP, le servir en local (`npx serve`) | marquer la release précédente comme courante |
| Envoi direct du ZIP aux testeurs | aucun après l'envoi | le plus simple | renvoyer l'ancien ZIP |

Quel que soit le canal :
- le déploiement est un **workflow distinct**, déclenché à la main sur un tag existant ;
- il passe par un *environment* GitHub protégé par l'approbation du propriétaire ;
- il ne prend que des artefacts dont les sommes correspondent au `SHA256SUMS` du tag.

Ce workflow sera écrit quand le canal sera choisi. Aucun déploiement n'a lieu sans accord.

### Bêta publique de la campagne navigateur

Le 23 décembre 2026, le propriétaire a choisi l’[adresse Pages existante](https://chrstphdm.github.io/zeroemit/) pour les 37 missions de la campagne. Cette décision porte sur le jeu navigateur. La distribution privée des actes 1 à 4 de `release/0.1` garde son propre circuit. La campagne se reconnaît à la mention « Bêta » sur l’accueil et près du numéro de version. Les sauvegardes restent sur la même origine. Le classement expérimental reste hors du site.

La première campagne numérotée est `0.1.0-beta.1`. Les modules de Release Please ont préparé la version du paquet racine et le manifeste dans la révision de campagne. Pour les retours des testeurs, relever la version et le commit affichés près du choix de langue. Le commit de la PR Pages identifie le workflow et celui de `CAMPAIGN` identifie le jeu.

La deuxième campagne `0.1.0-beta.2` utilise le calcul de préversion de Release Please sans la valeur initiale de `release-as`. Pour vérifier la transition, conserver une réussite et un brouillon dans un profil de test de la bêta 1, utiliser « Recharger » puis contrôler le score et le brouillon hors ligne. La révision précédente de la campagne est `2eddc25a1e49a13b589bc414e96c67dc72716584`.

Pour changer la version servie, proposer une PR sur `main` qui remplace `CAMPAIGN` dans `.github/workflows/pages.yml` par le SHA complet testé. La révision de jeu fixe les quatre composants dans `release/components.json`. La PR construit le jeu, sans déployer. Après les contrôles et l’accord du propriétaire, la fusion de cette modification déclenche Pages. Un lancement manuel sur `main` reconstruit la même révision. Contrôler ensuite le SHA de `build-info.json`, la reprise d’une ancienne partie et le rechargement hors ligne. Pour revenir en arrière, restaurer le précédent SHA vérifié par PR avec ses contrôles de version (la campagne initiale utilisait encore `0.0.0`) ou annuler la première PR de publication si le site la précède.

## 10. Passage en production

La version stable (`0.1.0`) suit le même chemin que les préversions :
1. une RC est validée ;
2. le propriétaire donne son accord ;
3. une PR `chore(release)` règle `release-as: 0.1.0` ;
4. la release PR est fusionnée ;
5. les artefacts sont construits et vérifiés ;
6. le déploiement est approuvé.

La version publique (Pages ou autre) est un canal distinct du canal bêta, choisi au moment de la stable.

## 11. Retour arrière (rollback)

- **Distribution** : on redéploie l'artefact de la version précédente, vérifié par son `SHA256SUMS`. On ne reconstruit pas dans l'urgence : les artefacts d'une version sont conservés avec elle.
- **Release défectueuse** :
  - on ne supprime pas et on ne déplace pas un tag publié ;
  - on corrige par une nouvelle préversion (`fix:` puis `beta.N+1`) ;
  - au besoin, on marque la GitHub Release défectueuse dans ses notes.
- **Release PR fusionnée par erreur** : on revient par une PR `revert:` sur la branche de release. Release Please proposera la version suivante ; un numéro n'est jamais réutilisé.

## 12. Liste de contrôle d'une release

1. La branche de release est à jour avec les PR voulues, et la CI est verte.
2. La release PR est relue : version attendue et CHANGELOG fidèle.
3. Le propriétaire a donné son accord pour la fusion.
4. Après la fusion, le tag et la GitHub Release existent, et le run `release-artifacts` est vert.
5. Le manifeste est contrôlé : version, commit, composants, toolchain, sommes.
6. La recette navigateur de la candidate est faite et consignée.
7. Le propriétaire a donné son accord pour le déploiement privé, puis le déploiement est fait.
8. Le compte rendu est publié sur l'issue de la release et sur #97.
