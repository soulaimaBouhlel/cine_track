import { User } from './user.model';
import { Film } from './film.model';

/** Critique (review) d'un film par un utilisateur (collection "reviews"). */
export interface Review {
  id: number;
  userId: number;
  filmId: number;
  /** Note de 1 à 5 étoiles. */
  rating: number;
  text: string;
  /** true = le texte est masqué tant que le lecteur ne clique pas. */
  spoiler: boolean;
  createdAt: string;
  /** Rempli par json-server quand on demande `?_expand=user`. */
  user?: User;
  /** Rempli par json-server quand on demande `?_expand=film`. */
  film?: Film;
}

/** Ce que le formulaire de review envoie (le reste est ajouté par le service). */
export interface ReviewDraft {
  rating: number;
  text: string;
  spoiler: boolean;
}
