# Dashboard perso — conception v1

## Intention

Un tableau de bord personnel qui regroupe les applications du quotidien de Valentin, utilisable
sur iPhone, iPad et Mac avec une interface pensée pour chaque appareil (pas une page rétrécie).
Socle déjà en place : PWA React/Vite/Tailwind v4, GitHub Pages, Firebase (Auth lien e-mail + Firestore),
synchro « local d'abord ».

## Objectifs

- Modules v1 : **Accueil** (vue d'ensemble), **Agenda**, **Rappels**, **Objectifs**, **Cuisine**,
  **Thèmes**, **Réglages**.
- Trois formats réellement distincts : téléphone, tablette, ordinateur.
- Thème par défaut beige avec accents vert nacré (RAL 6035), et une collection d'une vingtaine de thèmes.

## Hors périmètre (pour plus tard, à discuter)

- Widget (mis de côté).
- Notifications, groupes de tâches modifiables, façon définitive d'ajouter des tâches à l'agenda.
- Visuel final des recettes (Valentin a un modèle existant à retravailler).
- Liste de courses, récurrence avancée des événements.

## Anti-objectifs

- Une seule mise en page étirée selon la largeur.
- Des données perdues entre appareils, ou une app inutilisable sans compte.
- Du texte illisible : tout texte ≥ 4,5:1 de contraste, dans tous les thèmes.

## Approches envisagées

1. **Formats** — (a) CSS seul avec des points de rupture ; (b) détection du format (largeur + type de
   pointage) exposée à React et au CSS (`data-form` sur `<html>`), avec des structures différentes par
   format. **Retenu : (b)**, car les écrans changent de structure (onglets / rail / barre latérale,
   vues d'agenda différentes), pas seulement de taille. Un iPad reste « tablette » même avec un
   clavier, grâce au type de pointage.
2. **Thèmes** — (a) feuilles CSS écrites à la main par thème ; (b) palettes de 6 couleurs dont toutes les
   variantes (texte secondaire, accent lisible, texte sur accent…) sont calculées en JS avec ajustement
   automatique du contraste. **Retenu : (b)**, testé automatiquement pour chaque thème.
3. **Repas** — (a) un document par semaine ; (b) un document par jour. **Retenu : (b)**, cohérent avec la
   règle « un document par date » (pas d'écrasement entre appareils).

## Données (Firestore `users/{uid}/…`, même nom de collection en local)

| Collection | Document | Contenu |
|---|---|---|
| `events` | id | `title, date, endDate?, allDay, start?, end?, group, note` |
| `reminders` | id | `title, kind: once/daily/someday, date?, time?, days[] (1=lun…7=dim, vide = tous les jours), important, done, doneOn{date:true}, note` |
| `goals` | id | `title, success, targetDate?, group, milestones[{id,title,date?,done}], actions[{id,title,done}], archived, achieved, achievedOn?` |
| `recipes` | id | `name, category: entree/plat/dessert/boisson/sauce, servings?, prep?, cook?, ingredients[], steps[], notes` |
| `meals` | `YYYY-MM-DD` | `midi[{text, recipeId?}], soir[{text, recipeId?}]` |
| `prefs` | `main` | `theme, nightTheme, firstName` |

Chaque document porte `updatedAt` (fusion « le plus récent gagne ») et, dans le cloud, `syncedAt`
(heure du serveur, pour ne relire que les changements). Une suppression laisse une marque
`{ deleted: true, updatedAt }`. Groupes d'agenda fixes en v1
(Perso, Travail, Famille, Santé, Loisirs, Administratif).

## Formats

- **Téléphone** (< 700 px) : barre d'onglets en bas (Accueil, Agenda, Rappels, Objectifs, Cuisine),
  Thèmes et Réglages depuis l'accueil ; feuilles qui montent du bas ; balayage gauche/droite dans
  l'agenda ; agenda « liste » pour jour et semaine, mois compact à points ; objectifs en frise verticale ;
  index alphabétique latéral pour les recettes.
- **Tablette** (pointage tactile, ou 700–1100 px) : rail d'icônes repliable (déplié en paysage) ;
  vues en deux colonnes (listes de rappels / contenu) ; agenda semaine en grille horaire ; recette en
  deux colonnes en paysage.
- **Ordinateur** (≥ 1100 px, souris) : barre latérale fixe, accueil sur deux colonnes, agenda mois avec
  libellés d'événements, raccourcis clavier (←/→, t, j/s/m, n, /, Échap), recettes en colonnes façon index.

```
Ordinateur — Accueil                       Téléphone — Accueil
┌────────┬───────────────────┬──────────┐  ┌──────────────┐
│ marque │ Vue d'ensemble     date      │  │ date         │
│        ├───────────────────┼──────────┤  │ Bonjour      │
│ nav    │ Objectifs          │ Aujourd' │  │ ┌──────────┐ │
│        │ (frises de jalons) │ hui (vert│  │ │Aujourd'hui││
│        │                    │ nacré)   │  │ └──────────┘ │
│        │                    │ Au menu  │  │ Au menu      │
│ synchro│                    │ À venir  │  │ À venir …    │
└────────┴───────────────────┴──────────┘  ├──────────────┤
                                           │ onglets      │
                                           └──────────────┘
```

## Direction visuelle

- **Couleurs (thème « Lin et vert nacré »)** : lin `#E8E1D3` (fond), papier `#F4EFE6` (surfaces),
  encre verte `#1E2A22` (texte), vert nacré RAL 6035 `#1C542D` (accent et panneau principal),
  laiton `#B08443` (accent secondaire décoratif).
- **Typo** : Bodoni Moda (titres, chiffres des jours, noms de recettes) ; Hanken Grotesk (interface).
  Polices embarquées (aucune requête vers un service tiers).
- **Principes** : un seul élément fort par écran — le panneau vert nacré (Aujourd'hui, jour courant,
  en-tête de recette) ; le reste sur le lin, calme, séparé par des filets ; hiérarchie de rayons
  (panneaux 28 px, cartes 18 px, contrôles 12 px, puces rondes) ; titres de page en serif avec le mot
  clé en italique vert, comme dans les visuels de référence ; titres de sections en serif, sans
  capitales espacées ; microcopie française simple, verbes d'action.

## Laissé au constructeur

Détails d'espacement, icônes, animations discrètes (respect de « réduire les animations »), textes
d'aide et états vides.

## Décisions prises pendant la réalisation

- **Détection de l'iPad** : en plus du pointeur « grossier », un iPad se reconnaît à ses points de
  contact multiples alors qu'il se présente comme un Mac (`MacIntel`). Il garde donc son interface de
  tablette même avec un trackpad. Un PC tactile avec souris garde l'interface d'ordinateur.
- **Accueil** : sur Mac, objectifs et sept prochains jours à gauche, journée et menu à droite
  (colonnes équilibrées). Sur iPad, la journée et le menu côte à côte, puis les objectifs en pleine
  largeur, pour que les frises de jalons restent entières.
- **Contraste** : un fond « piste » (sélecteurs segmentés) est calculé par thème, et le texte
  secondaire est ajusté pour rester à 4,5:1 sur ce fond et sur le fond teinté de l'accent.
  Les éléments faits sont barrés et grisés, jamais rendus transparents.
- **Agenda** : dans une journée, ce qui est fait passe après ce qui reste à faire.
- **Recettes** : deux recettes ne peuvent pas porter le même nom (accents et majuscules ignorés),
  puisque les repas s'y relient par le nom au moment de la saisie.
- **Icône de l'app** : « D » italique en Bodoni Moda, lin sur vert nacré, souligné laiton.

### Notifications (ajout du 21 décembre)

- Web Push standard (bibliothèque `web-push`) plutôt que Firebase Cloud Messaging : pas de SDK de plus dans l'app, et les mêmes abonnements marchent sur iPhone, iPad et Mac.
- Une fonction minute qui ne lit qu'un planning précalculé par compte (`_push/{uid}`, champ `next`) : une seule lecture par minute quand rien n'est dû. Le planning couvre aujourd'hui et demain (et après-demain pour les événements), recalculé à chaque modification et à 00 h 01.
- Rien pour ce qui n'a pas d'heure (rappels sans heure, événements sur la journée). Événements : 10 minutes avant par défaut ; réglage commun à tous les appareils, dans `prefs.main.notify`, avec le fuseau dans `prefs.main.timeZone`.
- Plus de 15 minutes de retard (panne) : la notification n'est plus envoyée.
- Garde-fou maison plutôt que les alertes Cloud Monitoring (facturées par condition) : avertit à 50 % d'un quota gratuit, met en pause à 90 %.
- Tout le calcul (heures locales, planning, garde-fou) est indépendant du fuseau du serveur et testé ; un test vérifie que la règle des rappels quotidiens est la même que dans l'app.

### Synchro par changements (ajout du 21 décembre)

But : qu'une ouverture de l'app coûte quelques lectures, pas la collection entière (avant : tout
relu deux fois à chaque ouverture, environ 1 500 lectures avec 500 recettes).

- Repère par appareil et par collection (`cursors` dans le stockage local) : le plus grand
  `syncedAt` vu. À l'ouverture, abonnement aux seuls documents `syncedAt > repère`.
- Relecture complète : la première fois, avec un autre compte, et une fois par mois.
  Les anciens documents sans `syncedAt` en reçoivent un à la première relecture.
- Pas de marge sur le repère : une réponse de Firestore contient tout ce qui a été écrit avant
  elle ; le repère arrondi à la milliseconde inférieure relit le dernier document vu.
- Nos écritures en attente sortent un instant de la requête (heure serveur pas encore fixée) :
  les sorties (`removed`) sont ignorées, une vraie suppression arrive comme une marque.
- Hors connexion : `outbox` garde les identifiants changés ; à la connexion, l'app relit ces
  seuls documents, fusionne (le plus récent gagne) et envoie ce qui gagne.

### Objectifs : l'objectif comme dernière étape (ajout du 21 décembre)

- La frise se termine toujours par un drapeau, l'objectif lui-même, avec ou sans échéance.
  Le toucher valide l'objectif (`achieved`, `achievedOn` = le jour) ; le toucher à nouveau annule.
- Progression : jalons franchis + objectif, sur nombre de jalons + 1. Tous les jalons franchis,
  la barre n'est pas pleine : il reste l'objectif. Objectif atteint : barre pleine.
- Sous la barre : « Prochain jalon : … », puis « Prochaine étape : <intitulé de l'objectif> »,
  puis « Objectif atteint le … ».
- Fenêtre de modification : bouton « Retirer » à côté de l'échéance quand elle est remplie.

