import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Film } from '../models/film.model';
import { AuthService } from './auth.service';
import { LibraryService } from './library.service';
import { ToastService } from './toast.service';

/**
 * Regroupe les actions "watchlist" / "vu" déclenchées depuis les cartes de films.
 * Sans ce service, Accueil, Catalogue, Profil et Recommandations devraient
 * chacun répéter le même code (vérifier la connexion, appeler l'API, afficher
 * un toast) : on factorise => principe DRY ("Don't Repeat Yourself").
 */
@Injectable({ providedIn: 'root' })
export class FilmActionsService {
  private readonly auth = inject(AuthService);
  private readonly library = inject(LibraryService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  toggleWatchlist(film: Film): void {
    if (!this.requireLogin()) return;
    const wasInWatchlist = this.library.statusOf(film.id) === 'watchlist';
    this.library.toggleWatchlist(film.id).subscribe({
      next: () =>
        wasInWatchlist
          ? this.toast.info(`« ${film.title} » retiré de votre watchlist.`)
          : this.toast.success(`« ${film.title} » ajouté à votre watchlist.`),
      error: (err: Error) => this.toast.error(err.message),
    });
  }

  markWatched(film: Film): void {
    if (!this.requireLogin()) return;
    this.library.setStatus(film.id, 'watched').subscribe({
      next: () => this.toast.success(`« ${film.title} » marqué comme vu. Pensez à le noter !`),
      error: (err: Error) => this.toast.error(err.message),
    });
  }

  /** Redirige vers la connexion si besoin, en revenant ensuite sur la page actuelle. */
  private requireLogin(): boolean {
    if (this.auth.isLoggedIn()) return true;
    this.toast.info('Connectez-vous pour gérer votre watchlist.');
    this.router.navigate(['/connexion'], { queryParams: { returnUrl: this.router.url } });
    return false;
  }
}
