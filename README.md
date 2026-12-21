# Dashboard perso

Tableau de bord personnel : agenda, rappels, objectifs et cuisine, au même endroit.
Application web installable (PWA), sans serveur : hébergée sur GitHub Pages, comptes et synchronisation via Firebase.

**En ligne :** https://valentinmingat.github.io/Dashboard_perso/

## Ce que fait l'app

- **Accueil** : la journée (rendez-vous et rappels, cochables), le menu du jour, les sept prochains jours et les objectifs en cours.
- **Agenda** : vues jour, semaine et mois, numéros de semaine ISO, groupes de couleur. Affiche aussi les rappels datés et les jalons d'objectifs.
- **Rappels** : ponctuels, quotidiens (tous les jours ou certains jours), sans échéance, importants.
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
  lib/                    dates, recherche, firebase, auth (lien e-mail), cloud (Firestore)
  features/
    home/  agenda/  reminders/  goals/  cuisine/  themes/  settings/
scripts/                  fixtures (données d'exemple), captures, test de bout en bout, icônes
docs/                     conception
```

Chaque module garde sa logique pure à part (`logic.js`, `items.js`, `meals.js`…), testée avec Vitest.

## Thèmes

Une palette se résume à six couleurs : fond, surface, texte, accent, accent secondaire, panneau.
Tout le reste est calculé (`src/theme/buildTheme.js`), en ajustant les couleurs jusqu'à un contraste d'au moins 4,5:1 pour le texte et 3:1 pour les contours. Les tests le vérifient pour chaque palette.
Pour ajouter un thème : une ligne dans `src/theme/palettes.js`.

## Données et synchronisation

- Local d'abord : l'état est dans `localStorage` (`dashboard:v1`), l'app marche sans compte.
- Connecté : écriture locale puis cloud en arrière-plan ; à la connexion, fusion local/cloud (le plus récent `updatedAt` gagne), puis abonnements temps réel.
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
