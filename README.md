# CinéTrack 🎬

Application de suivi de films inspirée de Letterboxd : comptes utilisateurs, watchlist,
films vus, critiques notées sur 5 étoiles et **recommandations personnalisées**.

Projet du module *Framework Frontend* — Angular 22 · Tailwind CSS 4 · json-server.

## Lancer le projet

Prérequis : Node.js 20+ (testé avec Node 22).

```bash
npm install          # installe les dépendances
npm run dev          # lance json-server (port 3000) ET Angular (port 4200)
```

Ou dans deux terminaux séparés :

```bash
npm run api          # json-server --watch server/db.json --port 3000
npm start            # ng serve -> http://localhost:4200
```

| Commande           | Rôle                                                      |
|--------------------|-----------------------------------------------------------|
| `npm test`         | 29 tests unitaires (Vitest)                               |
| `npm run build`    | build de production dans `dist/`                          |
| `npm run db:reset` | remet la base à zéro (copie `db.seed.json` → `db.json`)   |

## Comptes de démonstration

| Email                  | Mot de passe | Profil de goûts        |
|------------------------|--------------|------------------------|
| demo@cinetrack.tn      | Demo1234     | SF, Nolan, Villeneuve  |
| yasmine@cinetrack.tn   | Yasmine123   | Animation, romance     |
| karim@cinetrack.tn     | Karim1234    | Thriller, crime, horreur |

## Affiches des films

Au premier affichage, l'application cherche automatiquement l'affiche de chaque film
(navigateur connecté à Internet requis) :

1. **TMDB** si une clé est configurée (voir ci-dessous) ;
2. sinon **l'API de Wikipédia** (gratuite, sans clé).

L'URL trouvée est enregistrée dans `server/db.json` (champ `posterUrl`) : la recherche
n'a lieu qu'une fois. En attendant, ou si rien n'est trouvé, une affiche colorée est générée.

Vous pouvez aussi fournir vos propres images : déposez-les dans `public/posters/` et
mettez `"posterUrl": "posters/mon-film.jpg"`. Une URL complète (`https://…`) ou un chemin
TMDB (`/abc.jpg`) fonctionnent aussi.

## API de films (optionnelle)

L'application fonctionne entièrement avec json-server (42 films fournis).
Pour importer d'autres films, récupérer les vraies affiches et afficher les
recommandations TMDB, collez une clé gratuite TMDB (API Key v3) dans
`src/environments/environment.development.ts` → `tmdbApiKey`.

## Structure

```
server/db.json              base de données json-server (users, films, reviews, entries)
src/app/core/models         interfaces TypeScript
src/app/core/services       services partagés (HTTP + état + recommandation)
src/app/core/guards         authGuard / guestGuard
src/app/shared/components   composants réutilisables (FilmCard, StarRating, ReviewForm...)
src/app/shared/pipes        pipes personnalisés (duration, truncate, timeAgo)
src/app/shared/directives   directives personnalisées (appPosterFallback, appRatingColor)
src/app/shared/validators   validateurs de formulaires personnalisés
src/app/pages               pages routées
```
# cine_track
