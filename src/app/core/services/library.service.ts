import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Observable, map, of, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { EntryStatus, LibraryEntry } from '../models/entry.model';
import { AuthService } from './auth.service';
import { FilmService } from './film.service';

/**
 * Bibliothèque de l'utilisateur connecté : watchlist + films vus (collection "entries").
 *
 * C'est l'exemple le plus parlant de SERVICE PARTAGÉ : les entrées sont gardées
 * dans un signal en mémoire. Quand FilmDetailComponent ajoute un film à la
 * watchlist, le badge de la Navbar ET les cartes du catalogue se mettent à jour
 * immédiatement, sans recharger la page, car ils lisent tous le même signal.
 */
@Injectable({ providedIn: 'root' })
export class LibraryService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly url = `${environment.apiUrl}/entries`;

  private readonly _entries = signal<LibraryEntry[]>([]);
  readonly entries = this._entries.asReadonly();

  /** Valeurs dérivées, utilisées par la Navbar et le Profil. */
  readonly watchlistCount = computed(
    () => this._entries().filter((e) => e.status === 'watchlist').length,
  );
  readonly watchedCount = computed(
    () => this._entries().filter((e) => e.status === 'watched').length,
  );

  constructor() {
    /**
     * effect() s'exécute une première fois, puis à chaque fois qu'un signal lu
     * à l'intérieur change. Ici : à chaque connexion/déconnexion on recharge
     * (ou on vide) la bibliothèque.
     */
    effect(() => {
      const user = this.auth.currentUser();
      if (user) {
        this.http
          .get<LibraryEntry[]>(this.url, { params: { userId: user.id } })
          .subscribe({ next: (entries) => this._entries.set(entries), error: () => {} });
      } else {
        this._entries.set([]);
      }
    });
  }

  /** Statut d'un film pour l'utilisateur connecté ("watchlist", "watched" ou null). */
  statusOf(filmId: number): EntryStatus | null {
    return this._entries().find((e) => e.filmId === filmId)?.status ?? null;
  }

  /** Entrées d'un utilisateur avec le film associé (page Profil). */
  getByUser(userId: number, status?: EntryStatus): Observable<LibraryEntry[]> {
    const params: Record<string, string | number> = { userId, _expand: 'film', _sort: 'addedAt', _order: 'desc' };
    if (status) params['status'] = status;
    return this.http
      .get<LibraryEntry[]>(this.url, { params })
      // _expand=film renvoie le film brut : on uniformise aussi son affiche
      .pipe(map((entries) => entries.map((e) => (e.film ? { ...e, film: FilmService.normalize(e.film) } : e))));
  }

  /**
   * Place un film dans la watchlist ou dans les films vus.
   *  - pas encore d'entrée => POST (création)
   *  - entrée existante    => PATCH (changement de statut)
   */
  setStatus(filmId: number, status: EntryStatus): Observable<LibraryEntry> {
    const user = this.auth.currentUser();
    if (!user) return throwError(() => new Error('Connectez-vous pour gérer votre bibliothèque.'));

    const existing = this._entries().find((e) => e.filmId === filmId);
    if (existing) {
      if (existing.status === status) return of(existing); // rien à faire
      return this.http
        .patch<LibraryEntry>(`${this.url}/${existing.id}`, { status, addedAt: new Date().toISOString() })
        .pipe(tap((updated) => this.replaceLocal(updated)));
    }
    const entry: Omit<LibraryEntry, 'id'> = {
      userId: user.id,
      filmId,
      status,
      addedAt: new Date().toISOString(),
    };
    return this.http
      .post<LibraryEntry>(this.url, entry)
      .pipe(tap((created) => this._entries.update((list) => [...list, created])));
  }

  /** Retire complètement un film de la bibliothèque. */
  remove(filmId: number): Observable<void> {
    const existing = this._entries().find((e) => e.filmId === filmId);
    if (!existing) return of(undefined);
    return this.http
      .delete<void>(`${this.url}/${existing.id}`)
      .pipe(tap(() => this._entries.update((list) => list.filter((e) => e.id !== existing.id))));
  }

  /** Bascule watchlist <-> rien (bouton "+ Watchlist" des cartes). */
  toggleWatchlist(filmId: number): Observable<unknown> {
    return this.statusOf(filmId) === 'watchlist' ? this.remove(filmId) : this.setStatus(filmId, 'watchlist');
  }

  private replaceLocal(updated: LibraryEntry): void {
    this._entries.update((list) => list.map((e) => (e.id === updated.id ? updated : e)));
  }
}
