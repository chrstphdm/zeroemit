# conformance/parser/

Corpus de l'analyseur syntaxique (ADR 0010) : ce que le vrai Nextflow dit de chaque fichier, et que le simulateur doit redire à l'identique.

- `valid/` : extraits en syntaxe stricte qui couvrent le sous-ensemble du simulateur ; `nextflow lint` n'y trouve rien.
- `invalid/` : erreurs de débutant et constructions absentes de la syntaxe stricte (erreurs de syntaxe, erreurs signalées après l'analyse, avertissements).
- `expected.json` : diagnostics de `nextflow lint` pour chaque fichier (gravité, ligne, colonne, message), avec la version de Nextflow utilisée.

Ajouter un cas : créer le fichier `.nf`, puis régénérer `expected.json` avec la version épinglée :

```bash
bash conformance/parser/record.sh                       # nextflow sur le PATH (devcontainer)
NEXTFLOW=/chemin/vers/nextflow bash conformance/parser/record.sh
```

Ne jamais modifier `expected.json` à la main : il ne vaut que s'il sort du vrai Nextflow.
