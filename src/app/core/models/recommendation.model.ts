import { Film } from './film.model';

/** Un film recommandé, avec son score et l'explication affichée à l'utilisateur. */
export interface Recommendation {
  film: Film;
  /** Similarité entre 0 et 1 (affichée en % avec le pipe `percent`). */
  score: number;
  /** Ex. : ["Science-fiction", "Christopher Nolan"]. */
  reasons: string[];
}

/** Ce que le service renvoie à la page Recommandations. */
export interface RecommendationResult {
  /** "personalized" = profil assez riche ; "popular" = démarrage à froid. */
  mode: 'personalized' | 'popular';
  items: Recommendation[];
  /** Les caractéristiques préférées de l'utilisateur (genres, réalisateurs...). */
  topTastes: { label: string; weight: number }[];
}
