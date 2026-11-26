import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';
import { HomeComponent } from './pages/home/home.component';
import { FilmListComponent } from './pages/film-list/film-list.component';
import { FilmDetailComponent } from './pages/film-detail/film-detail.component';
import { LoginComponent } from './pages/login/login.component';
import { RegisterComponent } from './pages/register/register.component';
import { NotFoundComponent } from './pages/not-found/not-found.component';

/**
 * TABLE DE ROUTAGE : associe chaque URL à un composant.
 *
 *  - `title`         : titre de l'onglet du navigateur
 *  - `:id`           : paramètre de route, lu avec ActivatedRoute dans le composant
 *  - `canActivate`   : guard qui protège la route (connexion obligatoire)
 *  - `loadComponent` : CHARGEMENT PARESSEUX (lazy loading). Le code de la page
 *                      n'est téléchargé que lorsqu'on y va => premier chargement
 *                      plus rapide. (Visible dans `ng build` : "Lazy chunk files".)
 *  - `**`            : toute autre URL => page 404. Toujours EN DERNIER car le
 *                      routeur prend la PREMIÈRE route qui correspond.
 *
 * Attention à l'ordre : 'films/nouveau' doit être AVANT 'films/:id', sinon
 * "nouveau" serait interprété comme un id.
 */
export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'CinéTrack — Accueil' },
  { path: 'films', component: FilmListComponent, title: 'Catalogue — CinéTrack' },
  {
    path: 'films/nouveau',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/film-form/film-form.component').then((m) => m.FilmFormComponent),
    title: 'Ajouter un film — CinéTrack',
  },
  {
    path: 'films/importer',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/tmdb-import/tmdb-import.component').then((m) => m.TmdbImportComponent),
    title: 'Importer depuis TMDB — CinéTrack',
  },
  { path: 'films/:id', component: FilmDetailComponent, title: 'Film — CinéTrack' },
  {
    path: 'films/:id/modifier',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/film-form/film-form.component').then((m) => m.FilmFormComponent),
    title: 'Modifier un film — CinéTrack',
  },
  { path: 'connexion', component: LoginComponent, canActivate: [guestGuard], title: 'Connexion — CinéTrack' },
  { path: 'inscription', component: RegisterComponent, canActivate: [guestGuard], title: 'Inscription — CinéTrack' },
  {
    path: 'profil',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/profile/profile.component').then((m) => m.ProfileComponent),
    title: 'Mon profil — CinéTrack',
  },
  {
    path: 'recommandations',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/recommendations/recommendations.component').then((m) => m.RecommendationsComponent),
    title: 'Recommandations — CinéTrack',
  },
  { path: '**', component: NotFoundComponent, title: 'Page introuvable — CinéTrack' },
];
