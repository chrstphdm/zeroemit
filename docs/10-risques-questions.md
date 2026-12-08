# 10 — Risques et questions ouvertes

## Risques

| Risque | Effet | Parade |
| --- | --- | --- |
| Le simulateur diverge du vrai Nextflow | Le joueur apprend un comportement faux | Conformité sur chaque solution ; sous-ensemble volontairement étroit ; erreur explicite hors sous-ensemble |
| Les modèles HPC et cloud sont trop simplistes | Intuitions fausses sur l'ordonnancement ou les coûts | Modèles documentés et affichés comme « simplifiés » ; relecture par quelqu'un qui administre un cluster ; bonus sur un vrai SLURM en conteneurs |
| Les expressions Groovy sont trop variées | Code valide refusé par le simulateur | Cibler la syntaxe stricte ; élargir au fil des niveaux, pas pour « être complet » |
| Nextflow évolue (types, sorties de workflow, nouvelles syntaxes) | Niveaux dépassés | Version épinglée par version du jeu ; conformité relancée à chaque sortie de Nextflow |
| tree-sitter-nextflow ne couvre pas tout | Messages d'erreur flous | Évaluation au jalon 0 ; repli sur un parser maison |
| Le simulateur absorbe tout le temps de développement | Le jeu tarde | Mode local livré tôt (jalon 1) |
| Accusation de copie de Gitvana | Réputation | Règles de `01-inspirations.md` ; inspirations citées publiquement |
| Peu de contributeurs | Le jeu reste petit | Format YAML sans code ; défi « écrire un niveau » |

## Questions ouvertes

- [ ] Univers narratif et nom définitif (`02-univers.md`)
- [ ] Svelte ou Preact pour le jeu
- [ ] Version de Nextflow épinglée au jalon 0 (au moins 26.04, syntaxe stricte par défaut)
- [ ] Publication des résultats : bloc `output` ou `publishDir` dans l'acte 5, selon la version épinglée
- [ ] Le cluster SLURM en conteneurs fonctionne-t-il dans Codespaces ?
- [ ] Faut-il un niveau bonus avec un émulateur local de stockage objet pour l'acte 9 ?
- [ ] Classement en ligne des scores un jour (demanderait un serveur, hors v1) ?
