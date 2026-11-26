import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe, NgClass, SlicePipe, TitleCasePipe, UpperCasePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { LibraryEntry } from '../../core/models/entry.model';
import { Film } from '../../core/models/film.model';
import { Review } from '../../core/models/review.model';
import { AuthService } from '../../core/services/auth.service';
import { FilmActionsService } from '../../core/services/film-actions.service';
import { LibraryService } from '../../core/services/library.service';
import { ReviewService } from '../../core/services/review.service';
import { ToastService } from '../../core/services/toast.service';
import { FilmCardComponent } from '../../shared/components/film-card/film-card.component';
import { ReviewListComponent } from '../../shared/components/review-list/review-list.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

type Tab = 'watchlist' | 'watched' | 'reviews';

/** PROFIL de l'utilisateur connecté (route protégée par authGuard). */
@Component({
  selector: 'app-profile',
  imports: [RouterLink, NgClass, DatePipe, DecimalPipe, SlicePipe, TitleCasePipe, UpperCasePipe, FilmCardComponent, ReviewListComponent, EmptyStateComponent],
  templateUrl: './profile.component.html',
})
export class ProfileComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly library = inject(LibraryService);
  protected readonly actions = inject(FilmActionsService);
  private readonly reviewService = inject(ReviewService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  protected readonly activeTab = signal<Tab>('watchlist');
  protected readonly entries = signal<LibraryEntry[]>([]);
  protected readonly reviews = signal<Review[]>([]);
  protected readonly loading = signal(true);

  protected readonly tabs: { id: Tab; label: string }[] = [
    { id: 'watchlist', label: 'Watchlist' },
    { id: 'watched', label: 'Films vus' },
    { id: 'reviews', label: 'Mes critiques' },
  ];

  /**
   * On filtre les entrées chargées (avec le film) selon le statut ACTUEL dans le
   * service partagé : si l'utilisateur retire un film de sa watchlist depuis
   * une carte, il disparaît immédiatement de la liste.
   */
  protected readonly watchlist = computed(() => this.filmsWithStatus('watchlist'));
  protected readonly watched = computed(() => this.filmsWithStatus('watched'));

  protected readonly averageGiven = computed(() => {
    const list = this.reviews();
    return list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : null;
  });

  /** Genre le plus fréquent parmi les films vus. */
  protected readonly favoriteGenre = computed(() => {
    const counts = new Map<string, number>();
    for (const film of this.watched()) for (const g of film.genres) counts.set(g, (counts.get(g) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  });

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) return; // impossible grâce au guard, mais TypeScript demande la vérification
    forkJoin({
      entries: this.library.getByUser(user.id),
      reviews: this.reviewService.getByUser(user.id),
    }).subscribe({
      next: ({ entries, reviews }) => {
        this.entries.set(entries);
        this.reviews.set(reviews);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  protected countFor(tab: Tab): number {
    return tab === 'watchlist' ? this.watchlist().length : tab === 'watched' ? this.watched().length : this.reviews().length;
  }

  /** La modification se fait sur la fiche du film (là où se trouve le formulaire). */
  protected onEditReview(review: Review): void {
    this.router.navigate(['/films', review.filmId]);
  }

  protected onDeleteReview(review: Review): void {
    if (!confirm('Supprimer cette critique ?')) return;
    this.reviewService.delete(review.id).subscribe(() => {
      this.reviews.update((list) => list.filter((r) => r.id !== review.id));
      this.toast.info('Critique supprimée.');
    });
  }

  private filmsWithStatus(status: 'watchlist' | 'watched'): Film[] {
    const live = this.library.entries();
    return this.entries()
      .filter((e) => live.some((l) => l.filmId === e.filmId && l.status === status))
      .map((e) => e.film)
      .filter((f): f is Film => !!f);
  }
}
