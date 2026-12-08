# levels/

Un fichier YAML par niveau, rangé par acte (`act-01-groovy/`, `act-02-channels/`…). Le format est décrit dans [`docs/07-format-niveau.md`](../docs/07-format-niveau.md).

`examples/` contient des niveaux d'exemple qui servent à figer le format au jalon 0. Ils ne sont pas joués.

Règles :

- données synthétiques et minuscules uniquement ;
- `starter` et `solution` passent `nextflow lint` ;
- textes d'histoire neutres tant que l'univers n'est pas choisi (`docs/02-univers.md`) ;
- aucun contenu propre à une organisation : les packs privés vivent dans leur propre dépôt.
