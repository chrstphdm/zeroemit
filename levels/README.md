# levels/

Un fichier YAML par niveau, rangé par acte (`act-01-read-the-map/`, `act-02-tiles-in-motion/`…). Le format est décrit dans [`docs/07-format-niveau.md`](../docs/07-format-niveau.md), l'univers dans [`docs/02-univers.md`](../docs/02-univers.md).

`pack.yaml` fait de ce dossier le pack `zeroemit` (ADR 0012) : tout autre `*.yaml` dessous est un niveau.

Les actes 1 à 5 et les premières missions de l’acte 8 se jouent dans le navigateur. Les tests de conformité et de jeu vérifient les solutions avec `pnpm test`.

Les actes 6 et 7 et les missions 10.1 et 10.3 restent en chantier, hors de la v1. `pnpm levels:check-local` lance Nextflow et nf-test sur ces exercices. Voir le [guide de démarrage](../docs/05-mode-local.md#passer-aux-exercices-avec-nextflow) pour ajouter les nouveaux exercices à un dossier existant.

`examples/` contient des niveaux d'exemple qui servent à figer le format au jalon 0 et de référence aux tests. Ils ne sont pas joués ; leur place (acte, ordre) ne doit pas prendre celle d'un niveau de la campagne.

Règles :

- cartes et données synthétiques et minuscules uniquement ;
- polluants, stations et terrains pris dans le glossaire de `docs/02-univers.md` ;
- chaque niveau part d'un problème visible sur la carte ;
- `solution` passe `nextflow lint`. Une erreur de syntaxe dans `starter` est réservée aux missions où il faut la réparer.
- aucun contenu propre à une organisation : les packs privés vivent dans leur propre dépôt.
