import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Review, ReviewDraft } from '../models/review.model';
import { AuthService } from './auth.service';
import { FilmService } from './film.service';

/**
 * Service HTTP des CRITIQUES (collection "reviews").
 * Il utilise lui-même AuthService : un service peut en injecter un autre.
 */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/reviews`;

  /**
   * Critiques d'un film, de la plus récente à la plus ancienne.
   * `_expand=user` demande à json-server d'ajouter l'objet "user" lié via userId
   * (comme une jointure SQL).
   */
  getByFilm(filmId: number): Observable<Review[]> {
    return this.http.get<Review[]>(this.url, {
      params: { filmId, _expand: 'user', _sort: 'createdAt', _order: 'desc' },
    });
  }

  /** Critiques écrites par un utilisateur, avec le film associé. */
  getByUser(userId: number): Observable<Review[]> {
    return this.http
      .get<Review[]>(this.url, { params: { userId, _expand: 'film', _sort: 'createdAt', _order: 'desc' } })
      .pipe(map((reviews) => reviews.map((r) => (r.film ? { ...r, film: FilmService.normalize(r.film) } : r))));
  }

  /** Les N dernières critiques du site (page d'accueil). */
  getLatest(limit = 4): Observable<Review[]> {
    return this.http.get<Review[]>(this.url, {
      params: { _expand: ['user', 'film'], _sort: 'createdAt', _order: 'desc', _limit: limit },
    });
  }

  getAll(): Observable<Review[]> {
    return this.http.get<Review[]>(this.url);
  }

  /** Crée une critique pour l'utilisateur connecté. */
  create(filmId: number, draft: ReviewDraft): Observable<Review> {
    const user = this.auth.currentUser();
    if (!user) return throwError(() => new Error('Vous devez être connecté.'));
    const review: Omit<Review, 'id'> = {
      ...draft,
      filmId,
      userId: user.id,
      createdAt: new Date().toISOString(),
    };
    return this.http.post<Review>(this.url, review);
  }

  update(id: number, draft: ReviewDraft): Observable<Review> {
    return this.http.patch<Review>(`${this.url}/${id}`, draft);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
