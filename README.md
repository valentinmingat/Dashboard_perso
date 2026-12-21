# Dashboard perso

Tableau de bord personnel qui regroupe mes applications du quotidien.
Application web installable sur téléphone (PWA), sans serveur : hébergée sur GitHub Pages, comptes et synchronisation via Firebase.

**En ligne :** https://valentinmingat.github.io/Dashboard_perso/

## Stack

React + Vite + Tailwind CSS v4, lucide-react (icônes), recharts (graphiques), oxlint (lint), Firebase JS SDK (Auth + Firestore).

## Commandes

```bash
npm install
npm run dev          # développement
npm run lint
npm run build
npm run preview      # tester le build
npm run screenshots  # captures 320/375/390 px, clair et sombre (après build) → screenshots/
node scripts/icons.mjs  # régénérer les icônes PNG depuis public/icons/icon.svg
```

## Organisation

```
src/
  App.jsx                 navigation (#/…), thème
  store/StoreProvider.jsx état local + synchro cloud (local d'abord)
  lib/                    firebase, auth (lien e-mail), cloud (Firestore), dates
  pages/                  Accueil, Réglages
  modules/                une application du dashboard par dossier
    index.js              registre des modules
    journal/              module d'exemple (une note par jour)
```

### Ajouter une application

1. Créer `src/modules/<id>/index.jsx` sur le modèle de `journal` : `id`, `title`, `icon`, `accent`, `collections`, `Card` (résumé sur l'accueil), `Page` (écran complet).
2. L'ajouter dans `src/modules/index.js`.
3. Lire/écrire avec `useCollection('<collection>')` et `put` / `remove` de `useStore()`. Un document par date (`YYYY-MM-DD`) de préférence.

Rien à changer côté Firebase : la règle Firestore couvre toutes les collections sous `users/{uid}/`.

## Données et synchronisation

- Local d'abord : l'état est dans `localStorage` (`dashboard:v1`), l'app marche sans compte.
- Connecté : écriture locale puis cloud en arrière-plan ; à la connexion, fusion local/cloud (le plus récent `updatedAt` gagne), puis abonnements temps réel.
- Firestore : `users/{uid}/{collection}/{id}`. Règles dans `firestore.rules`.
- Réglages : export/import JSON, réinitialisation complète.

## Mise en place Firebase (console)

1. Projet « Dashboard perso » → ajouter une app Web → copier `firebaseConfig` dans `src/lib/firebaseConfig.js`.
2. Authentication → Sign-in method → Email/Password → activer « Lien par e-mail (connexion sans mot de passe) ».
3. Authentication → Settings → Domaines autorisés → ajouter `valentinmingat.github.io`.
4. Firestore → créer la base (région UE) → onglet Règles → coller `firestore.rules` → Publier.

## Déploiement

Chaque push sur `main` déploie sur GitHub Pages (`.github/workflows/deploy.yml`).
Réglage du dépôt : Settings → Pages → Source = « GitHub Actions ».
