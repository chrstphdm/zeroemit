# FlowRenderer — transfert VS Code / ChatGPT

## Mission immédiate : V0.5.2, validation sémantique
Lire CLAUDE.md, docs/STATUS.md, docs/09-roadmap.md, PRODUCT.md, DESIGN.md (si présent) et ADR 0016 avant toute modification. Respecter les règles du dépôt, dont impeccable pour les travaux UI. Ce document complète ces règles, ne les remplace pas.

Le prototype FlowRenderer V0.5.1 (SVG/JS autonome) est une référence expérimentale, pas un package de production. Il est fourni séparément sous forme d'archive flowrenderer-v0.5.1.zip dans la conversation ChatGPT. L'extraire sous experiments/flowrenderer/ avec un package.json local {"private":true,"type":"commonjs"} pour les modules CommonJS de ce laboratoire (monorepo ESM). Ne pas intégrer à packages/game avant validation. Ne pas réécrire le simulateur pour satisfaire le renderer.

## Protocole local
Depuis la racine du dépôt, avec Node et pnpm épinglés :
1. Vérifier git status et la version de Nextflow dans .nextflow-version. Utiliser NXF_AGENT_MODE=false pour les commandes natives.
2. pnpm install --frozen-lockfile ; pnpm build ; pnpm typecheck ; pnpm test.
3. Enregistrer de nouveau les références natives ciblées via pnpm conformance:record cases/filter-truth cases/map-null cases/view-closure cases/branch-basic cases/join-basic cases/join-duplicates cases/combine cases/collect-to-list cases/group-tuple cases/fork cases/mix. Examiner le diff de conformance/runs.json ; ne jamais corriger les références pour faire passer un test.
4. Exécuter node experiments/flowrenderer/test.cjs et node experiments/flowrenderer/semantic-test.cjs.
5. Exécuter depuis la racine node experiments/flowrenderer/export-zeroemit-traces.mjs .zeroemit/flow-traces 20 puis node experiments/flowrenderer/test-imported.cjs .zeroemit/flow-traces. Ces scripts sont dans l'archive. Adapter les chemins et détecter tout défaut de l'outillage plutôt que le masquer.
6. Comparer les états intermédiaires avec la sémantique officielle et les invariants de la trace ; les sorties natives ne prouvent pas l'équivalence des ordonnancements. Importer plusieurs graines dans la démo, vérifier les rejets, parents, fermetures, ports et console. Ne pas considérer les tests synthétiques comme preuve de conformité native.

## Critères bloquants
- filter : rejet visible et inspectable, jamais de channel fictif ni de dépollution implicite.
- map : null non émis ; view : texte de stdout/viewLines distinct de la valeur transmise.
- branch : première condition satisfaite, port réel ; fork : chaque abonnement reçoit sa propre occurrence.
- mix : entrelacement sans garantie d'ordre global ; join : appariement et rejets ; combine : réutilisation des entrées.
- collect/toList/groupTuple : fermeture, valeurs vides et filiation. Tester les différences de structure et les cas limites pris en charge.
- Ne pas inférer liste/tuple, queue/value, états de tâches, temps ou consommation/libération sans preuve ; marquer les états inconnus. Une trace tronquée n'est pas une fin normale.
- flatten et options/opérateurs non implémentés : expérimentaux ou non pris en charge, ne pas élargir le simulateur hors du curriculum sans décision.
- Si le contrat de trace est insuffisant, documenter précisément les contre-exemples et proposer un ADR séparé ; aucune migration Svelte Flow/ELK à ce stade.

## Livrables de retour
Committer uniquement les sources du laboratoire, tests reproductibles, et un rapport Markdown/JSON compact sous experiments/flowrenderer/reports/ ; inclure SHA du code testé, versions Nextflow/Node/pnpm, commandes et codes de sortie, nombres de cas et graines, échecs avec préfixes de trace minimaux, revue visuelle et limites. Ajouter quelques traces synthétiques du jeu exportées par le véritable simulateur, représentatives et sans chemins locaux ni données privées. Les exports complets restent sous .zeroemit/ (ignoré). Ne jamais committer secrets, logs bruts, dépendances ou work Nextflow.
Mettre à jour docs/STATUS.md selon les conventions du dépôt. Commits en anglais, compte rendu en français. Pousser sur feat/flowrenderer-conformance, ne pas fusionner main. Une PR draft sert au suivi ; la validation pédagogique reste bloquante.

## Suite
ChatGPT relit la branche, les rapports et les contre-exemples ; propose ou implémente les corrections sur une branche dédiée. La session locale les teste et republie les résultats. Après validation seulement : contrat de trace enrichi si nécessaire, migration Svelte Flow/ELK, intégration Svelte. TerrainRenderer reste un chantier indépendant.
