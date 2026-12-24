# Ce que le jeu vérifie avant de certifier une mission

Revue des 37 missions navigateur du 23 décembre 2026, [#211](https://github.com/chrstphdm/zeroemit/issues/211). En 3.2, une réponse qui reconstituait les noms des fichiers dans `view` validait l’exercice sans produire une seule paire. La sortie reste un critère nécessaire. Pour les 35 exercices guidés, le jeu vérifie aussi le travail effectué. Les deux défis ouverts conservent leurs contrôles de résultats et de ressources.

| Mission | Preuve recherchée |
| --- | --- |
| 1.1 | Le message suit les trois données du départ quand elles changent. |
| 1.2 | La fiche change avec les mesures. Une clé présente avec la valeur zéro est reconnue. |
| 1.3 | Le camion change de tournée. 10 est exclu et 11 est inclus. |
| 1.4 | Les six totaux et leur somme sont recalculés. |
| 1.5 | Les détours et les comptes par rive changent. Un total de 20 laisse passer les piétons. |
| 1.6 | Le bilan suit un carnet où un seul site porte de l’huile. |
| 2.1 | Les chemins affichés proviennent de `fromPath`. Le contrôle existant ajoute un fichier. |
| 2.2 | Chaque numéro vient de `fromList`. Une seconde liste contient quatre arrêts. |
| 2.3 | Le message complet existe à la sortie de `map`, y compris pour un fichier ajouté. |
| 2.4 | Les jetons proviennent de paires complètes. Une nouvelle photo complète la paire de B02. |
| 2.5 | Les deux entrées de `mix` contribuent aux lignes et un fichier supplémentaire est transmis. |
| 3.1 | Le filtre élimine des relevés. Un second essai teste 10 et 11. |
| 3.2 | Chaque ligne affichée descend de la ligne CSV correspondante et d’un tuple contenant les trois champs et un chemin typé vers le bon fichier. Une seconde tournée change les lignes. |
| 3.3 | Les deux sorties de `branch` alimentent la console. Le nombre de sites avec de l’huile varie. |
| 3.4 | Les deux documents alimentent la jointure. Le cadastre arrive dans un autre ordre. |
| 3.5 | Les groupes alimentent les lignes, y compris si une rive contient un seul arrêt et l’autre trois. |
| 3.6 | La combinaison reçoit mission et catalogue. La liste des sites à traiter varie. |
| 3.7 | Le jeton de `toList` garde quatre paires. Leurs valeurs suivent les sites retenus. |
| 4.1 | Les deux fichiers sortis du tamis alimentent la console, directement ou via une variable. Ils portent le même nom dans deux dossiers distincts. |
| 4.2 | Chaque identifiant correspond au fichier transporté jusqu’au traitement. |
| 4.3 | Les sorties affichées proviennent des tâches dont le parallélisme est contrôlé. |
| 4.4 | Chaque ligne provient de la bonne sortie, sol ou boues. |
| 4.5 | Les boudins du lot sont consommés et les relevés traités alimentent la console. |
| 4.6 | Les trois traitements partagent une référence et fournissent les relevés affichés. |
| 4.7 | Après correction, les lignes proviennent des fichiers produits par les tâches. |
| 4.8 | Défi ouvert. Le jeu contrôle les traitements, les seuils et le budget. |
| 5.1 | La chaîne des tâches conserve le sol et les boues, dont les résultats sont affichés. |
| 5.2 | Les trois bordereaux réunis par `collect` alimentent effectivement le compostage. |
| 5.3 | Les tâches reçoivent les entrées filtrées et limitées. Les lancements existants varient les paramètres. |
| 5.4 | Les paires utilisées par le module fourni proviennent du workflow `prepare`. Le jeu modifie B01 et ajoute B03, puis vérifie les trois tâches et leurs résultats. |
| 5.5 | Défi ouvert. Les filières sont libres dans les limites du budget, des seuils et du traitement des résidus. |
| 5.6 | Les reçus affichés proviennent de la chaîne de trois tâches. |
| 8.1 | Les valeurs associées par `map` suivent la mesure de chaque plage. |
| 8.2 | La jointure reçoit les deux CSV et suit une autre répartition des sites. |
| 8.3 | Les valeurs proviennent du fichier traité. Un autre prélèvement change les deux mesures. |
| 8.4 | Les comparaisons portent sur les valeurs numériques par ligne. Les cas 9/10, 10/9 et 10/10 distinguent les raccourcis. |
| 8.5 | La jointure et le regroupement alimentent le bilan, y compris avec deux et quatre flacons et des valeurs répétées. |

## Portée

Les essais supplémentaires s’exécutent dans le worker sans modifier les fichiers enregistrés, le texte du joueur ou la trace affichée. Les 22 variantes ajoutées ont été confrontées aux solutions dans Nextflow 26.10.7. Les exercices sur les stations suivent aussi les fichiers et leurs liens dans la trace. Les tests navigateur couvrent le refus de certification, le retour dans la console et le déblocage après une solution équivalente.

Les premiers exercices demandent de conserver les données fournies pour pouvoir les remplacer dans une copie du script. Déplacer toutes les entrées dans une fonction peut empêcher cette vérification. Les validations portent sur des cas choisis et sur les valeurs observables. Elles ne prouvent pas la correction pour toutes les entrées possibles, ni la lecture de chaque champ à l’intérieur d’une closure. Les certifications historiques et les records restent acquis. L’observation d’une première partie reste prévue en bêta.
