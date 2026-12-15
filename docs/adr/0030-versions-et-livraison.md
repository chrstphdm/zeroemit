# 0030 — Versions, branches de release et livraison

- Statut : accepté (par le propriétaire, 2026-12-15)
- Date : 2026-12-15

## Contexte

Une bêta privée des actes 1 à 4 se prépare (#97). Sa référence fonctionnelle est figée à `40e72eaba92136028ea190c0950ba5c694c72d69`. Le développement du simulateur continue sur `main`, et l'intégration graphique (BiomeRenderer, FlowRenderer, pack graphique) est menée par ChatGPT.

Le dépôt n'a ni tag ni release. Les paquets sont tous privés et en `0.0.0`. Le dépôt est public, et `pages.yml` publie `main` sur GitHub Pages à chaque push. Il faut :
- un numéro de version ;
- une branche de bêta qui n'embarque pas les nouveautés de `main` ;
- des artefacts traçables ;
- une distribution privée qui ne se confonde pas avec la création d'une release.

## Décision

1. **Une seule version applicative**, le champ `version` du `package.json` racine, tenue par **Release Please** en mode manifeste (`release-please-config.json`, `.release-please-manifest.json`), action officielle épinglée par SHA. Pas de release par paquet interne. Tags `v<version>`.
2. **Préversions SemVer** : `0.1.0-beta.N`, puis `0.1.0-rc.N`, puis `0.1.0`, réglées dans la configuration de Release Please (`docs/RELEASING.md`, point 2). La première version est `0.1.0-beta.1`.
3. **Branche `release/0.1`** créée depuis `40e72ea`. Release Please ne tourne que sur `release/**`. Seuls y entrent, par PR :
   - l'outillage de release ;
   - l'intégration graphique ;
   - les corrections reprises de `main` par cherry-pick.
   `main` reste la branche de développement.
4. **Conventional Commits** pour les titres de PR et les sujets de commits, vérifiés par `pr-conventions.yml`. L'historique n'est pas réécrit.
5. **Les contrôles qualité sont ceux de la CI**, rendue réutilisable (`workflow_call` avec `ref`). Le workflow de release la rejoue sur le tag lui-même avant de fabriquer les artefacts.
6. **Artefacts reproductibles** : ZIP du jeu, manifeste de construction (`zeroemit.build-manifest/1` : version, commit, composants graphiques, toolchain, lockfile, run CI, empreintes), SBOM CycloneDX, licences, `SHA256SUMS`. La version et le commit sont injectés dans le jeu à la construction.
7. **Release ≠ déploiement** :
   - un tag ou une GitHub Release ne déclenche aucune publication du jeu ;
   - le ZIP n'est pas attaché à la GitHub Release publique ;
   - le déploiement privé est un workflow distinct, manuel, derrière un *environment* approuvé par le propriétaire ;
   - son canal reste à choisir.
8. **Moindre privilège** :
   - permissions déclarées par workflow ;
   - actions épinglées par SHA ;
   - pas de `pull_request_target` ;
   - token de release fourni par une GitHub App dédiée si elle existe ;
   - aucune exception aux rulesets.

## Conséquences

- La bêta est reproductible et identifiable : version, commit, moteurs, toolchain et contrôles passés sont lisibles dans le manifeste.
- Chaque correction destinée à la bêta passe deux fois en revue (sur `main`, puis en cherry-pick). C'est le prix de l'isolement.
- Sans GitHub App, la release PR ouverte par `GITHUB_TOKEN` n'a pas de CI automatique : il faut la relancer à la main.
- Le ruleset de `main` doit être étendu à `release/**` par le propriétaire.
- Les types de commit `content` et `schema` sont abandonnés au profit de portées (`feat(levels):`).

## Questions ouvertes (décisions du propriétaire)

- Canal de distribution privée : hébergement authentifié (Cloudflare Access ou équivalent), dépôt privé de bêta, ou envoi direct du ZIP.
- Avenir de `pages.yml` avant toute arrivée de contenu graphique sur `main`.
- GitHub App ou PAT *fine-grained* pour la release PR.

## Options écartées

- **Release depuis `main`** : la bêta embarquerait tout ce qui y a été fusionné depuis `40e72ea`.
- **Une release par paquet** (`node-workspace`) : les paquets ne sont pas publiés ; plusieurs numéros n'auraient aucun sens pour le joueur.
- **semantic-release** : il publie à chaque push, sans release PR relisible avant le tag.
- **ZIP attaché à la GitHub Release** : sur un dépôt public, ce serait une publication.
- **PAT classique ou acteur de contournement du ruleset** : privilèges excessifs.
