# Dashboard perso

Tableau de bord personnel : agenda, rappels, objectifs et cuisine, au même endroit.
Application web installable (PWA), sans serveur : hébergée sur GitHub Pages, comptes et synchronisation via Firebase.

**En ligne :** https://valentinmingat.github.io/Dashboard_perso/

## Ce que fait l'app

- **Accueil** : la journée en entier (rendez-vous et rappels côte à côte, cochables), les trois prochains événements des sept jours à venir, les deux objectifs dont l'échéance est la plus proche et les deux prochains repas. Sur ordinateur, tout tient dans l'écran sans défiler ; une colonne trop longue défile à l'intérieur, son bas estompé. Sur téléphone, les blocs se suivent dans le même ordre.
- **Agenda** : vues jour, semaine et mois, numéros de semaine ISO, groupes de couleur. Affiche aussi les rappels datés et les jalons d'objectifs. Un nouvel événement s'ouvre directement dans sa fenêtre de création.
- **Rappels** : ponctuels, quotidiens (tous les jours ou certains jours), sans échéance, importants. « Ajouter un rappel » ouvre directement la fenêtre de création, sur la liste affichée comme sur l'accueil ; la date et l'heure se retirent d'un bouton.
- **Objectifs** : objectifs à long terme découpés en jalons datés, frise de progression, prochaines actions.
- **Cuisine** : carnet de recettes (ordre alphabétique, filtres entrées, plats, desserts, boissons, sauces et accompagnements ; recette en plein écran) et repas de la semaine avec autocomplétion sur le carnet.
- **Thèmes** : 23 palettes claires et sombres, thème de nuit automatique. Thème par défaut : lin et vert nacré (RAL 6035).
- **Réglages** : prénom, compte, sauvegarde (export, import), réinitialisation.

### Trois formats, trois interfaces

Le format est détecté au lancement et à chaque changement de taille (`src/app/classify.js`) :

- **iPhone** : barre d'onglets en bas, listes en cartes, bouton flottant, index alphabétique des recettes.
- **iPad** : menu latéral repliable en rail d'icônes (replié en portrait), mises en page sur deux colonnes.
- **Mac** : menu latéral complet, vue mois par défaut, raccourcis clavier (`n` nouvel élément, `/` recherche, `←` `→` `t` `j` `s` `m` dans l'agenda, `Échap` pour fermer).

## Stack

React + Vite + Tailwind CSS v4, lucide-react (icônes), Firebase JS SDK (Auth + Firestore), oxlint (lint), Vitest (tests), Playwright (captures et test de bout en bout).
Polices auto-hébergées : Bodoni Moda (titres) et Hanken Grotesk (texte).

## Commandes

```bash
npm install
npm run dev          # développement
npm run lint
npm test             # tests unitaires (dates, rappels, recherche, thèmes, formats…)
npm run build
npm run preview      # tester le build
npm run smoke        # test de bout en bout sur iPhone, iPad et Mac (après build)
npm run screenshots  # captures iPhone, iPad, Mac en clair et en sombre (après build) → screenshots/
node scripts/icons.mjs  # régénérer les icônes de l'app
```

`npm run screenshots` vérifie aussi, page par page, le format détecté, l'absence de débordement horizontal et d'erreur JavaScript. Avec `-- --axe <chemin vers axe.min.js>`, il contrôle en plus les contrastes (axe-core).

## Organisation

```
src/
  App.jsx                 pages, collections synchronisées, thème
  app/                    format (classify, formFactor), navigation par ancre (#/…), raccourcis
  components/             Shell (menu, onglets), Dialog, composants d'interface
  store/StoreProvider.jsx état local + synchro cloud (local d'abord), préférences
  theme/                  palettes, calcul des couleurs (contraste garanti), application
  lib/                    dates, recherche, firebase, auth (lien e-mail), cloud et synchro (Firestore)
  features/
    home/  agenda/  reminders/  goals/  cuisine/  themes/  settings/
scripts/                  fixtures (données d'exemple), captures, test de bout en bout, icônes
docs/                     conception
```

Chaque module garde sa logique pure à part (`logic.js`, `items.js`, `meals.js`…), testée avec Vitest.

## Thèmes

Une palette se résume à six couleurs : fond, surface, texte, accent, accent secondaire, panneau.
Tout le reste est calculé (`src/theme/buildTheme.js`), en ajustant les couleurs jusqu'à un contraste d'au moins 4,5:1 pour le texte, y compris sur les fonds de survol, et 3:1 pour les contours des champs et des cases. Les tests le vérifient pour chaque palette ; `npm run screenshots -- --theme tous --axe <chemin>` le contrôle sur les pages réelles (grand texte : 3,5:1 au minimum).
Pour ajouter un thème : une ligne dans `src/theme/palettes.js`.

## Données et synchronisation

- Local d'abord : l'état est dans `localStorage` (`dashboard:v1`), l'app marche sans compte.
- Connecté : écriture locale puis cloud en arrière-plan, puis suivi des changements en temps réel.
- Synchro par changements (`src/lib/sync.js`, `syncRunner.js`, `cloudCore.js`) : chaque écriture porte `syncedAt`, l'heure du serveur Firebase. À l'ouverture, l'appareil ne demande que ce qui a changé depuis sa dernière synchro ; il ne relit tout que la première fois, avec un autre compte, et une fois par mois par sécurité. La fusion garde la version la plus récente (`updatedAt`).
- Suppression : le document devient une marque `{ deleted: true }`, pour que les autres appareils la voient passer.
- Sans compte (ou avant que la connexion soit confirmée), les changements attendent dans `outbox` et partent à la connexion suivante.
- Vérifié contre l'émulateur Firestore, dans Node et dans Chromium, avec deux appareils : à la réouverture, 2 documents relus sur 30.
- Firestore : `users/{uid}/{collection}/{id}`, collections `events`, `reminders`, `goals`, `recipes`, `meals` (un document par date), `prefs`. Règles dans `firestore.rules`.
- Un plat est relié à sa recette par identifiant : renommer une recette met à jour les repas.
- Réglages : export/import JSON, réinitialisation complète.

## Mise en place Firebase (console)

1. Projet « Dashboard perso » → ajouter une app Web → copier `firebaseConfig` dans `src/lib/firebaseConfig.js`.
2. Authentication → Sign-in method → Email/Password → activer « Lien par e-mail (connexion sans mot de passe) ».
3. Authentication → Settings → Domaines autorisés → ajouter `valentinmingat.github.io`.
4. Firestore → créer la base (région UE) → onglet Règles → coller `firestore.rules` → Publier.

## Déploiement

Chaque push sur `main` lance le lint, les tests et le build, puis déploie sur GitHub Pages (`.github/workflows/deploy.yml`).
Réglage du dépôt : Settings → Pages → Source = « GitHub Actions ».

## Notifications (Cloud Functions)

Les rappels avec une heure arrivent à cette heure-là, les événements avec une heure de début quelques minutes avant (réglable dans Réglages → Notifications). Sur iPhone et iPad, il faut ouvrir l'app depuis l'écran d'accueil (iOS 16.4 ou plus).

Comment ça marche (`functions/`) :

- `notificationsOnWrite` : à chaque modification d'un rappel, d'un événement, des préférences ou des appareils, recalcule le planning du compte (`_push/{uid}`, illisible depuis l'app). Une demande d'essai (`users/{uid}/pushTests`) envoie aussitôt une notification.
- `notificationsMinute` : chaque minute, lit les seuls plannings arrivés à échéance et envoie les notifications (Web Push chiffré, clés VAPID créées au premier passage : privée dans `_server/vapid`, publique dans `public/push`).
- Garde-fou, à la 7e minute de chaque heure : lit la consommation dans Cloud Monitoring et la compare aux quotas gratuits. À 50 % d'un quota, notification d'avertissement ; à 90 %, les notifications se mettent en pause jusqu'à la remise à zéro (minuit heure du Pacifique, 9 h à Paris, ou début du mois).
- `maxInstances: 1` : une seule instance par fonction, impossible de s'emballer en parallèle.

Consommation prévue, très en dessous des quotas gratuits : environ 45 000 appels de fonction par mois (2 % de 2 millions), 1 500 lectures Firestore par jour (3 % de 50 000), 1 tâche planifiée sur 3 gratuites.

### Mise en ligne (une fois, puis à chaque changement dans `functions/`)

1. Console Firebase → passer au forfait Blaze, puis ⚙ → Utilisation et facturation → Détails et paramètres → alerte de budget à 1 €.
2. Ouvrir Cloud Shell (console.cloud.google.com, projet `dashboard-perso-ee458`, icône `>_` en haut à droite) et lancer :

   ```bash
   git clone https://github.com/valentinmingat/Dashboard_perso.git && cd Dashboard_perso
   (cd functions && npm ci)
   npx firebase-tools@latest login --no-localhost
   npx firebase-tools@latest deploy --only functions,firestore:rules --project dashboard-perso-ee458
   ```

   Au premier déploiement, Firebase active les services nécessaires et demande combien de jours garder les images des fonctions : garder la valeur proposée (elles ne coûtent alors rien).
3. Attendre une minute, puis sur chaque appareil : Réglages → Notifications → « Activer sur cet appareil », puis « M'envoyer un essai ».

Si une notification « Je n'arrive pas à lire la consommation Firebase (PERMISSION_DENIED) » arrive, donner au compte de service des fonctions le droit de lire la consommation (Cloud Shell) :

```bash
gcloud projects add-iam-policy-binding dashboard-perso-ee458 --member=serviceAccount:182580849547-compute@developer.gserviceaccount.com --role=roles/monitoring.viewer
```

Pour tout arrêter : console Google Cloud → Cloud Scheduler → suspendre la tâche `firebase-schedule-notificationsMinute-europe-west1`.
