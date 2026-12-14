# 0023 — Trace v2 et console synchronisée

- Statut : accepté (2026-12-14, par l'utilisateur)
- Date : 2026-12-14

## Contexte

L'ADR 0016 introduit la trace du simulateur, mais seul view identifie un rang stdout, et println ne possède aucun événement. La console présente actuellement tout le résultat avant le rejeu.

## Décision

La trace observée est versionnée (schemaVersion: 2). Une trace sans version est historique (v1) ou un aperçu du plan. En v2, view porte stdout et count (rang de départ et nombre de lignes) et println porte les mêmes champs, émis par le simulateur au moment où il ajoute ces lignes à stdout. view conserve sa filiation et son index dans viewLines ; aucune réécriture de la valeur. Le consommateur utilise la sortie exacte du RunResult, pas le texte des jetons. Un consommateur qui ne reconnaît pas la version ne doit pas interpréter la chronologie comme complète.

Le curseur indexe les événements observés, -1 avant le premier. La console est une projection de ce curseur ; en cas de trace tronquée ou incohérente, elle n'invente pas le reste et donne accès au résultat complet distinctement, hors rejeu. Les événements close sont visibles ; aucun temps réel n'est déduit des rangs. Les comparaisons de sorties restent basées sur le résultat intégral. Pour les scripts sans graphe, la console finale demeure disponible directement.

## Conséquences

Les événements `println` et les autres événements observés partagent la limite `TRACE_LIMIT` de 100 000 événements. Une exécution très bavarde peut donc tronquer sa trace plus tôt qu'en v1 ; stdout reste disponible intégralement hors rejeu. Le champ `count` de `view` est facultatif dans le type pour la compatibilité historique, mais le producteur v2 le renseigne ; un consommateur v2 doit refuser une chronologie incomplète.

FlowRenderer V0.5.1 nécessite une mise à jour de l'adaptateur/importateur pour v2 avant intégration. Le simulateur n'altère ni l'ordonnancement ni stdout. Les tests de conformité doivent le confirmer. Le transport du rejeu reste actuellement dans Flow ; le curseur est communiqué à l'application, première étape avant extraction d'un contrôleur unique. Les futurs événements de tâches ou de rétention nécessitent une décision séparée et des preuves.

Suivi #55, en coordination avec #51 et #53.
