# Essai sur les deux iPhone

Ces vérifications nécessitent des appareils Apple réels. Les contrôles automatisés de l’environnement cloud utilisent le code partagé et un navigateur ; ils ne prouvent pas le fonctionnement des menus iOS ni des gestes sur l’appareil.

1. Lancer `npm ci` puis `npm start` sur le Mac. Ouvrir le QR code dans Expo Go sur le premier iPhone, sur le même réseau Wi-Fi.
2. Créer le parcours exemple. Vérifier 8 → 29 mars 2027, 21 nuits et neuf étapes. Les nuits sont une suggestion, à ajuster aux transports réels.
3. Créer une activité. Définir un horaire et une durée, la modifier, puis la marquer réalisée.
4. Ajouter une deuxième activité et réordonner les deux par appui long. Réordonner également deux étapes avec leur poignée. Vérifier les dates et l’absence de déclenchement accidentel du formulaire pendant le geste.
5. Ajouter un logement réservé. Réduire les nuits de son étape : ses dates de réservation doivent rester identiques, avec un conflit si elles débordent de l’étape.
6. Dans la fiche d’une activité à Bangkok, changer « Jour du voyage » vers une journée d’une autre étape : vérifier son affichage à la nouvelle date et la conservation de Bangkok, de l’adresse et des coordonnées. Créer aussi un voyage de 20 jours (19 nuits), puis passer de 18 à 19 et 20 nuits d’étapes : le compteur doit conserver /19 et passer en rouge à 20/19.
7. Choisir une photo dans la photothèque et joindre un PDF puis une image depuis Fichiers. Vérifier l’aperçu local, le retour au voyage et le menu de partage du document.
8. Ajouter un lieu depuis un lien saisi, le marquer en favori. Placer un autre lieu sur la vue simplifiée et vérifier les coordonnées. L’ouverture d’Apple Plans utilise une application externe, avec ses propres besoins réseau.
9. Fermer puis relancer HuGoTrip. Vérifier la persistance des dernières modifications, de la photo et des documents.
10. Passer en mode avion une fois HuGoTrip chargée. Vérifier les journées, les pièces jointes, la vue simplifiée et l’ajout d’une activité. Réactiver le réseau.
11. Transmettre une copie du voyage par AirDrop. Sur l’autre iPhone, enregistrer l’archive dans Fichiers puis utiliser « Recevoir un voyage ». Vérifier le programme et les documents. Modifier la copie et constater que l’original reste indépendant.
12. Vérifier clair, sombre, thème automatique, clavier, fermeture des formulaires et défilement jusqu’aux boutons de sauvegarde sur chaque appareil.

Avant le départ : utiliser une installation native autonome, pas uniquement Expo Go ; fermer l’application, couper le Wi-Fi et les données cellulaires, puis la relancer à froid et refaire la vérification des documents. Vérifier également que la signature de l’application restera valide pendant le séjour selon le mode de distribution Apple retenu.

## Choix conservés pour la suite

- V2 : transports saisis (vols, trains, location de voiture) et rappels.
- Plus tard : calcul de trajets, recherche de lieux, budget, collaboration et éventuelle version web.
- Pas d’IA, de réservation commerciale intégrée, de communauté ni de publication des voyages.
