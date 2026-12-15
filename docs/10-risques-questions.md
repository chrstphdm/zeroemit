# 10 — Risques et questions ouvertes

## Risques

| Risque | Effet | Parade |
| --- | --- | --- |
| Le simulateur diverge du vrai Nextflow | Le joueur apprend un comportement faux | Conformité sur chaque solution ; sous-ensemble volontairement étroit ; erreur explicite hors sous-ensemble |
| Les modèles HPC et cloud sont trop simplistes | Intuitions fausses sur l'ordonnancement ou les coûts | Modèles documentés et affichés comme « simplifiés » ; relecture par quelqu'un qui administre un cluster ; bonus sur un vrai SLURM en conteneurs |
| Les expressions Groovy sont trop variées | Code valide refusé par le simulateur | Cibler la syntaxe stricte ; couvrir tout ce qu'un débutant peut écrire (ADR 0027), une famille de constructions à la fois, chacune vérifiée par la conformité |
| Nextflow évolue (types, sorties de workflow, nouvelles syntaxes) | Niveaux dépassés | Version épinglée par version du jeu ; conformité relancée à chaque sortie de Nextflow |
| La grammaire ANTLR change avec une version de Nextflow | Script de portage à adapter | Grammaire prise au tag épinglé ; corpus `conformance/parser/` rejoué à chaque montée de version (ADR 0010) |
| Le simulateur absorbe tout le temps de développement | Le jeu tarde | Mode local livré tôt (jalon 1) |
| Accusation de copie de Gitvana | Réputation | Règles de `01-inspirations.md` ; inspirations citées publiquement |
| Confusion avec Terra Nil (même thème) | Le jeu paraît dérivé | Blocs isométriques illustrés sur fond neutre, sans paysage continu et sans carte qui reverdit (ADR 0021, ADR 0025), aucune image ni mécanique de Terra Nil ; mécanique de code ; Terra Nil cité comme voisin thématique |
| Triche au classement | Classement sans valeur | Rejeu sur variantes cachées ; aucun score accepté sans rejeu (`11-classement.md`) |
| Code malveillant soumis au classement | Abus de l'Action GitHub | Le simulateur n'exécute que le sous-ensemble Nextflow et les stations virtuelles ; limites de temps et de tâches |
| Le thème paraît moralisateur | Le joueur décroche | Ton plein d'espoir et d'humour ; la pollution est un problème à résoudre |
| Peu de contributeurs | Le jeu reste petit | Format YAML sans code ; défi « écrire un niveau » |

## Questions ouvertes

- [ ] Disponibilité du nom : compte ou organisation GitHub `zeroemit`, domaine (`zeroemit.dev` ou `.org`)
- [ ] Soumission au classement : formulaire d'issue ou pull request
- [ ] Personnages : noms et rôles de la coordinatrice et du collègue (`02-univers.md`)
- [x] Svelte ou Preact pour le jeu : Svelte 5 (ADR 0003)
- [ ] Une application de bureau autour de la CLI (Tauri ou Electron), en plus du jeu navigateur ? À trancher par un ADR si on la retient ; son interface suivrait alors le skill `impeccable` (`CLAUDE.md`) et la plateforme de `PRODUCT.md` serait à revoir
- [x] Version de Nextflow épinglée au jalon 0 (au moins 26.04, syntaxe stricte par défaut) : 26.10.7, dans `.nextflow-version`
- [ ] Publication des résultats : bloc `output` ou `publishDir` dans l'acte 5, selon la version épinglée
- [ ] Le cluster SLURM en conteneurs fonctionne-t-il dans Codespaces ?
- [ ] Faut-il un niveau bonus avec un émulateur local de stockage objet pour l'acte 9 ?
- [ ] Classement en ligne des scores un jour (demanderait un serveur, hors v1) ?
