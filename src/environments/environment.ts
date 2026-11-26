/**
 * Configuration par défaut (PRODUCTION, utilisée par `ng build`).
 * Le code importe TOUJOURS ce fichier. Pendant `ng serve` (configuration
 * "development"), Angular le remplace par environment.development.ts
 * grâce à "fileReplacements" dans angular.json.
 */
export const environment = {
  production: true,
  /** URL de notre faux backend json-server. */
  apiUrl: 'http://localhost:3000',
  /**
   * Clé API TMDB (optionnelle). Laisser vide = l'application fonctionne
   * uniquement avec json-server. Clé gratuite : https://www.themoviedb.org/settings/api
   */
  tmdbApiKey: '',
  tmdbApiUrl: 'https://api.themoviedb.org/3',
  tmdbImageUrl: 'https://image.tmdb.org/t/p/w500',
  /**
   * API de Wikipédia : sert à trouver automatiquement les affiches SANS clé.
   * (gratuite, autorise les appels depuis le navigateur grâce à origin=*)
   */
  wikipediaApiUrl: 'https://en.wikipedia.org/w/api.php',
  /** Mettre false pour garder uniquement les affiches générées. */
  autoFetchPosters: true,
};
