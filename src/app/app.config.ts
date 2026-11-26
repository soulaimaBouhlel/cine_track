import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { routes } from './app.routes';
import { httpErrorInterceptor } from './core/http-error.interceptor';

// Données de langue française : le pipe `date` affichera "26 nov. 2026",
// le pipe `percent` "87 %", etc.
registerLocaleData(localeFr);

/**
 * Configuration globale de l'application (remplace l'ancien AppModule).
 * "providers" = ce qu'Angular met à disposition de toute l'application.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Routing + remonter en haut de page à chaque navigation
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    // HttpClient (nécessaire pour appeler json-server) + notre intercepteur d'erreurs
    provideHttpClient(withInterceptors([httpErrorInterceptor])),
    // Langue par défaut des pipes (date, number, percent...)
    { provide: LOCALE_ID, useValue: 'fr-FR' },
  ],
};
