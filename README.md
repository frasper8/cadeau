# Dossier 10·08·23

Un mini escape game romantique en français, construit en HTML/CSS/JavaScript sans compilation ni dépendances.

## Personnaliser le dossier

Les étapes et leurs contenus se modifient dans `CONFIG`, au début de `script.js`.

- Le premier dossier contient cinq questions et donne un chiffre lorsqu'elles sont toutes résolues. Les réponses Astro Bot acceptées sont volontairement limitées à Francesco ; le bouton « Lucie » s'échappe à l'approche du curseur.
- Les six étapes donnent six chiffres au total. Remplace `digit` pour choisir le code final à envoyer à Francesco.
- La date de Sainte Victoria est réglée sur le **15/11**, selon l'indication fournie.
- Le ticket à gratter révèle `assets/contrat-donation.png`.
- La chronologie contient les dix photos numérotées fournies, disposées dans leur ordre chronologique et mélangées au lancement.
- Le plan schématique pointe vers le bar Mamma Mia, cours Saleya dans le Vieux-Nice.
- La dernière étape compare `assets/foto_differences_originale.jpg` et `assets/foto_differences_retouchee.jpeg` en format natif 16:9. Les huit zones elliptiques (interactives sur les deux photos) sont calibrées dans `DIFFERENCES_LIST` et ne s'entourent qu'après détection.

La photo du puzzle se trouve dans `assets/foto_amsterdam.jpeg`. Le puzzle comporte 16 pièces ; la photo reste fortement floutée jusqu'à la résolution.

À la fin, le code s'affiche avec la consigne de l'envoyer à Francesco, qui répondra d'aller ouvrir la boîte aux lettres. La progression est conservée dans le navigateur ; « Réinitialiser la partie » l'efface sur cet appareil.

## Publier avec GitHub Pages

1. Ajoute les fichiers de ce dossier à un dépôt GitHub.
2. Dans **Settings → Pages**, choisis **Deploy from a branch**, puis la branche `main` et le dossier `/ (root)`.
3. Enregistre et attends la publication : GitHub Pages affichera l'adresse du site dans ses paramètres.

