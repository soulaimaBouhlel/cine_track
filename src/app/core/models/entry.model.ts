import { Film } from './film.model';

/**
 * Statut d'un film dans la bibliothèque d'un utilisateur :
 *  - "watchlist" : à voir plus tard
 *  - "watched"   : déjà vu
 */
export type EntryStatus = 'watchlist' | 'watched';

/** Ligne de la collection "entries" : relie un utilisateur à un film. */
export interface LibraryEntry {
  id: number;
  userId: number;
  filmId: number;
  status: EntryStatus;
  addedAt: string;
  /** Rempli par json-server avec `?_expand=film`. */
  film?: Film;
}
