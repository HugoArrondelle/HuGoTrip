# HuGoTrip

Carnet de voyage privé pour deux iPhone. React Native, Expo SDK 58 et TypeScript. Français, thèmes clair/sombre, données locales, aucun serveur ni clé API.

## Tester sur votre Mac et votre iPhone

Prérequis : Node.js 24 LTS et l’application **Expo Go** sur les deux iPhone, compatible avec le SDK Expo du projet.

```sh
cd HuGoTrip
npm ci
npm start
```

Connectez le Mac et l’iPhone au même Wi-Fi. Scannez le QR code du terminal avec l’appareil photo de l’iPhone, puis ouvrez dans Expo Go. Acceptez l’accès au réseau local si iOS le demande. Aucun abonnement Apple Developer n’est nécessaire pour ces essais. Le bouton « Essayer le parcours en Thaïlande » crée votre itinéraire du **8 au 29 mars 2027** : 21 nuits, réparties à titre de proposition. Les activités et logements sont à renseigner.

Expo Go sert au développement : le Mac fournit le programme via Metro. Le démarrage à froid sans réseau n’est pas garanti dans Expo Go. Les données, documents, polices et vues géographiques de HuGoTrip n’utilisent pas de réseau une fois l’app chargée. Pour un usage autonome en voyage, prévoyez ensuite une installation native signée et vérifiez le démarrage en mode avion sur chaque iPhone. Une signature de développement personnelle via Xcode est possible avec un compte Apple gratuit, avec les limites et renouvellements imposés par Apple ; TestFlight exige un abonnement Developer.

```sh
# Sur votre Mac avec Xcode, pour préparer une installation native locale :
npx expo run:ios --device
```

Cette commande n’a pas été exécutée dans l’environnement Linux. Les dossiers natifs générés sont ignorés par Git.

## Ce que contient cette première version

- Voyages avec ou sans date de départ, photo locale et duplication.
- Étapes, nuits et réorganisation par appui long sur la poignée. Les flèches sont également disponibles dans l’interface web de contrôle.
- Journées calculées à partir des étapes ; activités avec horaire facultatif, durée, notes, statut réalisé et réorganisation par appui long. Pour changer de journée ou d’étape, modifier la fiche.
- Logements avec adresse, prix libre (pas de conversion), lien, confirmation et statut à réserver/réservé. Les réservations datées restent fixes lorsque l’itinéraire change ; les conflits sont signalés.
- Lieux manuels et favoris ; liens saisis sans extraction automatique ; ouverture dans Apple Plans sur iOS.
- Carte interactive MapLibre, fond sobre OpenStreetMap/OpenFreeMap sans libellés, points numérotés et globe manipulable tant qu’aucune étape n’est localisée. Les continents et frontières Natural Earth sont embarqués pour le mode hors ligne. Les détails cartographiques utilisent Internet ; il n’y a pas de téléchargement de cartes détaillées hors ligne. La recherche Photon renseigne les coordonnées d’une destination sélectionnée. Quelques destinations courantes, dont le parcours thaïlandais, sont proposées hors ligne. En cas de coupure, une nouvelle étape peut être conservée explicitement sans position, puis localisée plus tard. Aucun point n’est inventé.
- PDF et images copiés dans les fichiers privés de l’application, avec association facultative à une activité ou un logement. Les images et PDF disposent d’une vue de consultation ; sur iOS, le PDF utilise le lecteur local de WKWebView. Un bouton permet aussi d’ouvrir le menu de partage du système. La consultation native doit encore être validée sur iPhone.
- Export/import d’une copie `.hugotrip.zip`, comprenant photo et documents. L’import ajoute un voyage indépendant, sans écraser un voyage existant.

## Transmettre le voyage

1. Dans le voyage : **… → Transmettre une copie**.
2. Envoyer l’archive par AirDrop, ou la conserver dans Fichiers.
3. Sur l’autre iPhone : ouvrir HuGoTrip, puis **Recevoir un voyage** sur l’accueil et sélectionner l’archive dans Fichiers.

Pas de synchronisation ni de fusion automatique. Chaque nouvelle transmission crée une copie. Supprimer vous-même les anciennes copies devenues inutiles. Le fichier contient vos documents privés ; choisissez son destinataire avec soin.

Limites : 15 Mo par pièce jointe, 40 Mo pour une archive et son contenu décompressé, 100 pièces jointes par voyage. Ne supprimez pas l’application sans exporter vos voyages. Une sauvegarde locale de la version précédente aide à récupérer des données illisibles, mais ne remplace pas un export. Les fichiers physiques ne sont pas nettoyés automatiquement à la suppression afin de ne pas casser les duplications partageant les mêmes fichiers locaux.

## Validation

```sh
npm run typecheck
npm test
npm run build:ios   # Bundle JavaScript/Hermes iOS, pas une compilation Xcode
npm run build:web   # Interface de contrôle sur navigateur
npx playwright install chromium
npm run test:ui
```

Les tests métier couvrent les dates, les réservations fixes, les duplications et le format de transfert. Les tests de parcours utilisent une fenêtre de 393 × 852 et vérifient création, activité, logement, persistance, pièce jointe, export/import et thème sombre. Ils ne remplacent pas la recette sur iPhone des gestes, de la photothèque et des menus système.

Le test d’interface démarre un serveur Python 3 sur le port 3000 si nécessaire. Pour utiliser un Chromium déjà installé : `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:ui`.

## Organisation

- `src/model.ts` : modèle validé avec Zod et calculs de dates en UTC.
- `src/storage.ts` : sauvegarde AsyncStorage sérialisée avec copie précédente.
- `src/archive.ts` : archive portable validée avant import, limites de décompression.
- `src/files.ts` : copie locale, pièces jointes et partage natif.
- `src/Main.tsx`, `src/forms.tsx`, `src/ui.tsx`, `src/RouteMap.tsx` : écrans, formulaires, thème et carte.

L’application web permet de contrôler le code partagé ; ce n’est pas une PWA hors ligne. Ses fichiers sont stockés en données locales de navigateur, avec les quotas de celui-ci. iOS est la plateforme cible.

## Carte et recherche de destinations

La carte est générée par MapLibre GL JS dans une WebView iOS et une iframe sur le web. `npm ci` exécute `scripts/prepare-map.cjs` pour embarquer MapLibre et les continents Natural Earth ; `src/mapRuntime.generated.ts` est ignoré par Git. Aucune clé API n’est nécessaire. Les attributions restent visibles sur la carte. MapLibre GL JS est sous licence BSD-3-Clause et Natural Earth est dans le domaine public.

Les requêtes de recherche vont vers `photon.komoot.io` (le texte saisi est transmis à ce service) ; les tuiles vont vers `tiles.openfreemap.org` (la zone consultée est demandée au fournisseur). Ces services publics sont soumis à leurs conditions et disponibilités ; cette V1 privée ne dispose pas d’un contrat de disponibilité. L’environnement cloud doit autoriser ces deux domaines pour tester leurs réponses réelles. Les tests de parcours simulent la réponse de recherche ; les tests du globe utilisent les données embarquées.

Le fond détaillé utilise désormais des tuiles vectorielles OpenFreeMap et un style local sans symboles ni libellés, au lieu des images CARTO. Un test de parcours simule un refus HTTP 401 du fournisseur : les points du voyage et la navigation restent disponibles avec le fond embarqué. L’accès réel au nouveau fournisseur reste à vérifier lorsque son domaine est autorisé dans le cloud.

## Journées et nuits prévues

À la création du voyage, définissez le nombre de jours ou les dates de départ et de retour. Les champs se synchronisent : 20 jours donnent 19 nuits (du 8 au 27 mars, par exemple). Les dates enregistrées définissent le dénominateur du compteur, indépendamment du nombre de nuits des étapes : 18/19, 19/19, puis 20/19. Au dépassement, l’anneau, le compteur et son libellé deviennent rouges. Les dates prévues du voyage ne changent pas en ajustant les nuits des étapes. Les journées supplémentaires restent visibles pour ne pas masquer le dépassement. Touchez le compteur pour modifier les dates ou la durée. Les voyages existants sans cible explicite reçoivent une durée initiale calculée à partir de leurs étapes, qui est ensuite conservée ; aucune activité ni pièce jointe n’est supprimée.

La vue Simple présente destinations, dates et contrôles de nuits. La vue Détaillé ajoute les logements et activités des étapes. La section « Appuyez pour planifier » représente les nuits restantes.

L’onglet Journées présente toutes les dates, y compris les journées sans étape et le jour du retour. Les cartes s’ouvrent au toucher ; la barre de dates permet de rejoindre une journée. Les activités restent réordonnables dans la journée ouverte. Sans dates précises, les cartes utilisent « Jour 1 », « Jour 2 », etc. Les réservations à dates fixes conservent leurs dates.

Dans la fiche d’une activité, « Jour du voyage » permet de la déplacer vers une autre journée, même au-delà de son étape initiale. Ce déplacement conserve l’étape, l’adresse, le lien et les coordonnées. Une activité non déplacée explicitement continue de suivre les dates de son étape. Les documents restent liés à la même activité.

## Accueil : mosaïque ou liste

L’accueil présente directement les voyages, avec un en-tête compact, leurs couvertures et deux modes d’affichage : mosaïque (deux colonnes sur iPhone, trois sur une grande fenêtre) ou liste avec vignettes. Le choix reste enregistré sur l’appareil, indépendamment des voyages exportés. Vos photos sont utilisées comme couvertures ; une illustration locale apparaît quand aucune photo n’a été choisie.

Les actions « Nouveau voyage » et « Importer » restent accessibles en bas de l’écran. L’état vide permet de créer un premier voyage ou d’essayer le parcours thaïlandais. Les captures `docs/design-accueil-mosaique.png` et `docs/design-accueil-liste.png` utilisent des voyages de démonstration isolés ; elles ne créent aucun voyage dans les données de l’utilisateur.
