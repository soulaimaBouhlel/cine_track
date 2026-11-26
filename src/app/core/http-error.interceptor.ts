import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from './services/toast.service';
import { environment } from '../../environments/environment';

/**
 * INTERCEPTEUR HTTP : chaque requête envoyée par HttpClient passe par cette
 * fonction (déclarée dans app.config.ts avec withInterceptors).
 * Ici on affiche un message clair si json-server n'est pas démarré, au lieu de
 * gérer cette erreur dans chaque composant.
 */
export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  // Les erreurs des API externes (TMDB, Wikipédia) sont gérées par leurs services
  if (!req.url.startsWith(environment.apiUrl)) return next(req);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0) {
        toast.error('Serveur injoignable : lancez « npm run api » (json-server sur le port 3000).');
      } else if (error.status >= 500) {
        toast.error('Erreur du serveur, réessayez plus tard.');
      }
      // On relance l'erreur pour que le composant puisse aussi réagir s'il le souhaite
      return throwError(() => error);
    }),
  );
};
