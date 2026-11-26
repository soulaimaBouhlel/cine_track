import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * GUARD (garde de route) : décide si on a le droit d'ouvrir une route.
 * Utilisé dans app.routes.ts avec `canActivate: [authGuard]`.
 *
 *  - connecté     => true (la page s'ouvre)
 *  - non connecté => on renvoie un UrlTree : Angular redirige vers /connexion
 *    en mémorisant la page demandée (?returnUrl=...) pour y revenir après.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn()
    ? true
    : router.createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } });
};

/** Inverse : les pages Connexion/Inscription n'ont pas de sens si on est déjà connecté. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? router.createUrlTree(['/profil']) : true;
};
