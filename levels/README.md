# levels/

Un fichier YAML par niveau, rangé par acte (`act-01-read-the-map/`, `act-02-tiles-in-motion/`…). Le format est décrit dans [`docs/07-format-niveau.md`](../docs/07-format-niveau.md), l'univers dans [`docs/02-univers.md`](../docs/02-univers.md).

`pack.yaml` fait de ce dossier le pack `zeroemit` (ADR 0012) : tout autre `*.yaml` dessous est un niveau.

Actes en mode navigateur : `act-01-read-the-map/`, `act-02-tiles-in-motion/`, `act-03-sort-and-assemble/` (vérifiés par la conformité de `pnpm test`, et joués dans le jeu par `packages/game/src/lib/checks.test.ts`).

Actes en mode local : `act-06-in-the-field/`, `act-07-sealed-kits/` (niveaux avec `tests`, vérifiés par `pnpm levels:check-local`).

`examples/` contient des niveaux d'exemple qui servent à figer le format au jalon 0 et de référence aux tests. Ils ne sont pas joués ; leur place (acte, ordre) ne doit pas prendre celle d'un niveau de la campagne.

Règles :

- cartes et données synthétiques et minuscules uniquement ;
- polluants, stations et terrains pris dans le glossaire de `docs/02-univers.md` ;
- chaque niveau part d'un problème visible sur la carte ;
- `starter` et `solution` passent `nextflow lint` ;
- aucun contenu propre à une organisation : les packs privés vivent dans leur propre dépôt.
