import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Film, FilmWithStats } from '../models/film.model';
import { Review } from '../models/review.model';
import { pickPosterField } from '../utils/poster-url';

/** Critères de tri proposés dans le catalogue. */
export type FilmSort = 'title' | 'year-desc' | 'year-asc' | 'rating';

/** Filtres envoyés à json-server. */
export interface FilmQuery {
  search?: string;
  genre?: string;
  sort?: FilmSort;
}

/**
 * Service HTTP des FILMS : toutes les requêtes vers /films passent par ici.
 * Les composants ne connaissent jamais l'URL de l'API : si demain on remplace
 * json-server par un vrai backend, seul ce fichier change.
 */
@Injectable({ providedIn: 'root' })
export class FilmService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/films`;

  /**
   * GET /films avec les paramètres de json-server :
   *  - q=texte          : recherche plein texte dans tous les champs
   *  - genres_like=X    : le tableau "genres" contient X (expression régulière)
   *  - _sort / _order   : tri côté serveur
   */
  /**
   * Uniformise un film reçu de l'API : quel que soit le nom du champ de l'affiche
   * (poster, Poster, poster_path, image...), il est recopié dans `posterUrl`,
   * le seul champ lu par les composants.
   */
  static normalize(raw: Film): Film {
    return { ...raw, posterUrl: pickPosterField(raw as unknown as Record<string, unknown>) };
  }

  getAll(query: FilmQuery = {}): Observable<Film[]> {
    let params = new HttpParams();
    if (query.search?.trim()) params = params.set('q', query.search.trim());
    if (query.genre) params = params.set('genres_like', query.genre);
    if (query.sort === 'title') params = params.set('_sort', 'title').set('_order', 'asc');
    if (query.sort === 'year-desc') params = params.set('_sort', 'year').set('_order', 'desc');
    if (query.sort === 'year-asc') params = params.set('_sort', 'year').set('_order', 'asc');
    return this.http
      .get<Film[]>(this.url, { params })
      .pipe(map((films) => films.map(FilmService.normalize)));
  }

  getById(id: number): Observable<Film> {
    return this.http.get<Film>(`${this.url}/${id}`).pipe(map(FilmService.normalize));
  }

  /** POST /films : json-server ajoute l'objet dans db.json et lui donne un id. */
  create(film: Omit<Film, 'id'>): Observable<Film> {
    return this.http.post<Film>(this.url, film);
  }

  /** PATCH = mise à jour partielle (seuls les champs envoyés sont modifiés). */
  update(id: number, changes: Partial<Film>): Observable<Film> {
    return this.http.patch<Film>(`${this.url}/${id}`, changes);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /** Vérifie si un film TMDB est déjà importé (évite les doublons). */
  findByTmdbId(tmdbId: number): Observable<Film | undefined> {
    return this.http
      .get<Film[]>(this.url, { params: { tmdbId } })
      .pipe(map((films) => films[0]));
  }

  /**
   * Films + note moyenne et nombre de critiques.
   * forkJoin lance les 2 requêtes EN PARALLÈLE et attend qu'elles soient finies.
   */
  getAllWithStats(query: FilmQuery = {}): Observable<FilmWithStats[]> {
    return forkJoin({
      films: this.getAll(query),
      reviews: this.http.get<Review[]>(`${environment.apiUrl}/reviews`),
    }).pipe(
      map(({ films, reviews }) => {
        const withStats = FilmService.attachStats(films, reviews);
        // Le tri par note ne peut pas être fait par json-server (champ calculé)
        if (query.sort === 'rating') {
          withStats.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0));
        }
        return withStats;
      }),
    );
  }

  /**
   * Fonction "pure" (même entrée => même sortie, aucun effet de bord), donc
   * facile à tester. `static` : on peut l'appeler sans instance du service.
   */
  static attachStats(films: Film[], reviews: Review[]): FilmWithStats[] {
    return films.map((film) => {
      const ratings = reviews.filter((r) => r.filmId === film.id).map((r) => r.rating);
      const sum = ratings.reduce((acc, r) => acc + r, 0);
      return {
        ...film,
        reviewCount: ratings.length,
        averageRating: ratings.length ? Math.round((sum / ratings.length) * 10) / 10 : null,
      };
    });
  }
}
