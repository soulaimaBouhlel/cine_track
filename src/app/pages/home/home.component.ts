import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FilmWithStats } from '../../core/models/film.model';
import { Review } from '../../core/models/review.model';
import { AuthService } from '../../core/services/auth.service';
import { FilmActionsService } from '../../core/services/film-actions.service';
import { FilmService } from '../../core/services/film.service';
import { LibraryService } from '../../core/services/library.service';
import { ReviewService } from '../../core/services/review.service';
import { FilmCardComponent } from '../../shared/components/film-card/film-card.component';
import { ReviewItemComponent } from '../../shared/components/review-item/review-item.component';

/**
 * Page d'ACCUEIL : bannière, films les mieux notés, ajouts récents, dernières critiques.
 * Composant "intelligent" (smart component) : il récupère les données via les
 * services puis les passe aux composants enfants (FilmCard, ReviewItem).
 */
@Component({
  selector: 'app-home',
  imports: [RouterLink, FilmCardComponent, ReviewItemComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  private readonly filmService = inject(FilmService);
  private readonly reviewService = inject(ReviewService);
  protected readonly auth = inject(AuthService);
  protected readonly library = inject(LibraryService);
  protected readonly actions = inject(FilmActionsService);

  /** État de la page sous forme de signals. */
  protected readonly films = signal<FilmWithStats[]>([]);
  protected readonly latestReviews = signal<Review[]>([]);
  protected readonly loading = signal(true);

  /** Valeurs dérivées : recalculées automatiquement quand `films` change. */
  protected readonly topRated = computed(() =>
    this.films()
      .filter((f) => f.averageRating !== null)
      .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0) || b.reviewCount - a.reviewCount)
      .slice(0, 6),
  );
  /** Les ids les plus grands = les derniers films ajoutés dans json-server. */
  protected readonly recentlyAdded = computed(() => [...this.films()].sort((a, b) => b.id - a.id).slice(0, 6));

  /** ngOnInit : appelé une fois, quand le composant est créé => bon endroit pour charger les données. */
  ngOnInit(): void {
    this.filmService.getAllWithStats().subscribe({
      next: (films) => {
        this.films.set(films);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    this.reviewService.getLatest(4).subscribe((reviews) => this.latestReviews.set(reviews));
  }
}
