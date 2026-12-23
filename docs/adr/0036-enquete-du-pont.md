# 0036 — Résoudre l’enquête avec les fichiers du terrain

Décision du propriétaire le 23 décembre 2026. Acceptée. Elle remplace la partie du programme de l’acte 8 consacrée à l’infrastructure dans les ADR [0028](0028-configuration-et-profil-navigateur.md) et [0029](0029-ordonnanceur-simule.md). Elle précise la transition des sauvegardes de l’[ADR 0035](0035-campagne-navigateur.md).

## Contexte

Après le moulin, le joueur sait relier le drone, le laboratoire et la station mobile. Quatre des cinq exercices suivants lui faisaient modifier une configuration de cluster. Le cinquième lui demandait de gérer une pénurie de mémoire. Pour localiser le rejet, Rachel a besoin de recouper les relevés des deux rives.

## Décision

Le joueur écrit dans `main.nf` pendant les cinq missions du centre régional. Les relevés du drone et du laboratoire se consultent en tableau ou en texte brut. Un passage au tamis permet de suivre le fichier émis par un processus. Au pont, le joueur relie deux canaux par numéro de flacon et groupe les résultats par côté. Le programme réutilise le sous-ensemble de Nextflow déjà approuvé.

Les cinq anciens exercices restent [archivés pour les tests du moteur](../../conformance/archive/levels/act-08-regional-centre/). Les contrôles natifs et les empreintes utilisent leurs clés historiques. Ces exercices sont absents du pack, des menus et des critères de victoire. L’ancien 8.5 reste un cas de test de comptabilité. Les défis de stratégie du jeu sont 4.8 et 5.5.

## Conséquences

Le parcours comprend toujours 37 missions. Le moulin mène au centre, puis 8.5 ouvre l’épilogue avec Rachel et le drone. Les cinq nouvelles missions ont leurs propres identifiants. Les anciens liens et la reprise d’une ancienne session du centre redirigent vers la première étape inachevée de l’enquête ou vers le pont si tout est terminé.

Les anciens brouillons, indices et scores sont conservés dans le fichier de progression au format 1. Ils ne valident aucune nouvelle mission et n’interviennent pas dans son score. Seules les missions de la campagne active comptent dans le total affiché. Les sauvegardes des actes 1 à 5 restent utilisables.
