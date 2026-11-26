import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Film, GENRES } from '../models/film.model';

/** Forme (simplifiée) d'un film renvoyé par la recherche TMDB. */
export interface TmdbSearchResult {
  id: number;
  title: string;
  original_title: string;
  release_date: string;
  overview: string;
  poster_path: string | null;
}

/** Forme (simplifiée) du détail d'un film TMDB avec `append_to_response=credits`. */
interface TmdbMovieDetails extends TmdbSearchResult {
  runtime: number | null;
  genres: { id: number; name: string }[];
  credits?: { crew: { job: string; name: string }[] };
}

interface TmdbPage<T> {
  results: T[];
}

/** Les noms de genres TMDB (en français) ne sont pas tous identiques aux nôtres. */
const GENRE_MAP: Record<string, string> = {
  'Science-Fiction': 'Science-fiction',
  Musique: 'Musical',
  Familial: 'Animation',
  Guerre: 'Histoire',
};

/**
 * Service HTTP vers une API EXTERNE : The Movie Database (TMDB).
 *
 * Pourquoi TMDB ? L'API Letterboxd n'est ouverte que sur demande et IMDb n'a pas
 * d'API publique gratuite. TMDB est gratuite (usage non commercial) et propose
 * même un endpoint de recommandations : /movie/{id}/recommendations.
 *
 * Fonctionnalité OPTIONNELLE : sans clé dans environment.ts, isEnabled = false
 * et l'application fonctionne uniquement avec json-server.
 */
@Injectable({ providedIn: 'root' })
export class TmdbService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.tmdbApiUrl;

  /** true si une clé TMDB est configurée. */
  readonly isEnabled = environment.tmdbApiKey.trim().length > 0;

  /** Paramètres communs : la clé et la langue française. */
  private params(extra: Record<string, string> = {}): HttpParams {
    return new HttpParams({ fromObject: { api_key: environment.tmdbApiKey, language: 'fr-FR', ...extra } });
  }

  /** Recherche de films par titre. */
  search(query: string): Observable<TmdbSearchResult[]> {
    return this.http
      .get<TmdbPage<TmdbSearchResult>>(`${this.base}/search/movie`, { params: this.params({ query }) })
      .pipe(map((page) => page.results));
  }

  /** Recommandations calculées par TMDB pour un film donné. */
  recommendations(tmdbId: number): Observable<TmdbSearchResult[]> {
    return this.http
      .get<TmdbPage<TmdbSearchResult>>(`${this.base}/movie/${tmdbId}/recommendations`, { params: this.params() })
      .pipe(map((page) => page.results.slice(0, 8)));
  }

  /** Détail complet converti au format de NOTRE modèle Film (prêt à être POSTé). */
  getAsFilm(tmdbId: number): Observable<Omit<Film, 'id'>> {
    return this.http
      .get<TmdbMovieDetails>(`${this.base}/movie/${tmdbId}`, { params: this.params({ append_to_response: 'credits' }) })
      .pipe(map((movie) => this.toFilm(movie)));
  }

  /** URL complète d'une affiche TMDB (les réponses ne contiennent que le chemin). */
  posterUrl(path: string | null): string {
    return path ? `${environment.tmdbImageUrl}${path}` : '';
  }

  /** Conversion TMDB -> modèle CinéTrack. */
  private toFilm(movie: TmdbMovieDetails): Omit<Film, 'id'> {
    const knownGenres: readonly string[] = GENRES;
    const genres = movie.genres
      .map((g) => GENRE_MAP[g.name] ?? g.name)
      .filter((g) => knownGenres.includes(g));
    const directors = movie.credits?.crew.filter((c) => c.job === 'Director').map((c) => c.name) ?? [];
    return {
      tmdbId: movie.id,
      title: movie.title,
      originalTitle: movie.original_title,
      year: Number(movie.release_date?.slice(0, 4)) || new Date().getFullYear(),
      director: directors.join(' et ') || 'Inconnu',
      genres: [...new Set(genres)],
      runtime: movie.runtime ?? 0,
      synopsis: movie.overview || 'Synopsis indisponible.',
      posterUrl: this.posterUrl(movie.poster_path),
    };
  }
}
