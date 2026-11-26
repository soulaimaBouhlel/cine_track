/**
 * Modèle d'un film tel qu'il est stocké dans json-server (collection "films").
 * Une "interface" TypeScript ne génère aucun code JavaScript : elle sert
 * uniquement à vérifier les types à la compilation.
 */
export interface Film {
  id: number;
  /** Identifiant du film chez TMDB (permet de récupérer affiche / recommandations). */
  tmdbId?: number | null;
  /** Titre exact de l'article Wikipédia anglais (sert à trouver l'affiche sans clé API). */
  wikiTitle?: string;
  title: string;
  originalTitle?: string;
  year: number;
  director: string;
  genres: string[];
  /** Durée en minutes (affichée avec notre pipe personnalisé `duration`). */
  runtime: number;
  synopsis: string;
  /** URL de l'affiche. Vide => la directive `appPosterFallback` dessine une affiche. */
  posterUrl: string;
}

/** Film enrichi avec des statistiques calculées à partir des reviews. */
export interface FilmWithStats extends Film {
  averageRating: number | null;
  reviewCount: number;
}

/** Liste fermée des genres proposés dans les formulaires et les filtres. */
export const GENRES = [
  'Action', 'Animation', 'Aventure', 'Comédie', 'Crime', 'Drame', 'Fantastique',
  'Histoire', 'Horreur', 'Musical', 'Mystère', 'Romance', 'Science-fiction', 'Thriller',
] as const;
