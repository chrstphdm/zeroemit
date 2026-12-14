# 0022 — Frontières architecturales et indépendance de l'univers

- Statut : accepté (2026-12-14, par l'utilisateur)
- Date : 2026-12-14

## Contexte

Zero Emit est le premier consommateur de deux moteurs graphiques expérimentaux. Un autre jeu d'apprentissage Nextflow, avec un univers culinaire par exemple, doit pouvoir réutiliser le socle sans embarquer le métier de la dépollution. Ce cas est un test de conception, pas un deuxième produit à développer.

## Décision

- BiomeRenderer : rendu spatial et catalogues graphiques configurables. Ne connaît ni les règles de dépollution, ni Nextflow, ni Zero Emit.
- FlowRenderer : visualisation spécialisée **Nextflow uniquement**, indépendante de l'univers et du simulateur concret. Connaît la sémantique documentée des opérateurs et projette des observations, ne réexécute pas le script, n'invente pas de résultats, d'états, d'ordre ou de temps. Un état non observable reste inconnu. Le format de trace et sa compatibilité sont versionnés.
- packages/sim : exécute le sous-ensemble Nextflow strict, sans DOM ni métier du jeu dans son code de production. Les cas de test peuvent utiliser des données synthétiques de Zero Emit.
- Console, éditeur, validation et contrôleur de rejeu restent dans Zero Emit pour l'instant, avec une API sans connaissance de l'univers. Pas de nouveau dépôt pour ces composants.
- L'application et ses adaptateurs possèdent les règles métier, les contenus, l'association des valeurs à des objets du monde, les palettes et sprites spécifiques. Un adaptateur peut fournir un libellé, une référence d'objet opaque ou une description graphique sans modifier la valeur source.
- Un seul curseur de rejeu pilote les vues ; l'exécution et le rejeu sont distingués. Les sorties console sont les sorties réelles, pas du texte reconstruit à partir de valeurs. Lorsque la trace ne suffit pas pour synchroniser une sortie, signaler la limite au lieu d'inventer une chronologie.

## Application progressive

Le monorepo existant est conservé. Les deux moteurs peuvent avoir des dépôts indépendants, mais leur création et leur intégration feront l'objet de chantiers séparés. Pas de quatrième dépôt ni d'abstraction multi-orchestrateur. Aucune refonte massive.

1. Contrôler les dépendances de production internes des packages actuels. Les dépendances de test sont distinguées ; leur présence ne donne pas un droit d'import en production.
2. Étendre le contrôle aux imports relatifs, alias, imports type et composants Svelte, puis aux futures frontières de modules. Documenter les exceptions temporaires précisément.
3. Isoler les couplages observés dans token.ts, flow.ts, tilesNamed et Console.svelte. Les modules réutilisables reçoivent des données, des événements et des callbacks via interfaces étroites. Le métier ne remonte pas dans les dépendances.
4. Ajouter un test de substitution de thème : deux fixtures synthétiques (terrain et cuisine), même topologie et mêmes invariants de rejeu, catalogues/résolveurs différents. Pas de logique conditionnelle par nom de jeu dans le socle. Aucun nouveau site.
5. Validation des traces et de la sémantique en coordination avec #51/#52. Une modification du contrat de trace exige des cas de conformité et des tests de compatibilité. Ne pas migrer de backend graphique avant cette validation.

## Conséquences

La CI doit refuser les dépendances interdites et les régressions de contrat. La revue de PR reste nécessaire : une règle statique ne prouve pas l'absence de métier. Une nouvelle dépendance structurelle exige une décision documentée. La branche main doit avoir des checks requis, à configurer séparément dans GitHub après vérification des noms des checks.

## Options écartées

- Un moteur universel multi-orchestrateur : coût sans besoin.
- Un dépôt indépendant pour chaque composant : maintenance excessive.
- Un socle pédagogique extrait dès maintenant : absence de deuxième consommateur réel.
- Une simple interdiction textuelle de mots métier : faux positifs et contournements.

Suivi : #53. Coordination : #50, #51 et #52.
