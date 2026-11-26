import { Component, DestroyRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, forkJoin, map, switchMap } from 'rxjs';
import { EntryStatus } from '../../core/models/entry.model';
import { Film } from '../../core/models/film.model';
import { Review, ReviewDraft } from '../../core/models/review.model';
import { AuthService } from '../../core/services/auth.service';
import { FilmActionsService } from '../../core/services/film-actions.service';
import { FilmService } from '../../core/services/film.service';
import { LibraryService } from '../../core/services/library.service';
import { RecommendationService } from '../../core/services/recommendation.service';
import { ReviewService } from '../../core/services/review.service';
import { ToastService } from '../../core/services/toast.service';
import { DurationPipe } from '../../shared/pipes/duration.pipe';
import { PosterFallbackDirective } from '../../shared/directives/poster-fallback.directive';
import { RatingColorDirective } from '../../shared/directives/rating-color.directive';
import { StarRatingComponent } from '../../shared/components/star-rating/star-rating.component';
import { ReviewFormComponent } from '../../shared/components/review-form/review-form.component';
import { ReviewListComponent } from '../../shared/components/review-list/review-list.component';
import { FilmCardComponent } from '../../shared/components/film-card/film-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

/**
 * Page DÉTAIL d'un film (/films/:id). C'est la page la plus riche en imbrication :
 *
 *   FilmDetailComponent
 *    ├── StarRating        (note moyenne)
 *    ├── ReviewForm        └── StarRating (saisie)
 *    ├── ReviewList        └── ReviewItem └── StarRating
 *    └── FilmCard (films similaires) └── StarRating
 */
@Component({
  selector: 'app-film-detail',
  imports: [
    RouterLink, DecimalPipe, DurationPipe, PosterFallbackDirective, RatingColorDirective,
    StarRatingComponent, ReviewFormComponent, ReviewListComponent, FilmCardComponent, EmptyStateComponent,
  ],
  templateUrl: './film-detail.component.html',
})
export class FilmDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly titleService = inject(Title);
  private readonly filmService = inject(FilmService);
  private readonly reviewService = inject(ReviewService);
  private readonly recoService = inject(RecommendationService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);
  protected readonly library = inject(LibraryService);
  protected readonly actions = inject(FilmActionsService);

  /**
   * @ViewChild donne au parent une référence vers un composant enfant de son
   * template : ici pour appeler reviewForm.reset() après une publication.
   */
  @ViewChild(ReviewFormComponent) private reviewForm?: ReviewFormComponent;

  protected readonly film = signal<Film | null>(null);
  protected readonly reviews = signal<Review[]>([]);
  protected readonly similar = signal<Film[]>([]);
  protected readonly loading = signal(true);
  protected readonly notFound = signal(false);
  protected readonly saving = signal(false);
  /** Critique en cours de modification (null = pas en mode édition). */
  protected readonly editing = signal<Review | null>(null);

  /** Note moyenne calculée à partir des critiques chargées. */
  protected readonly average = computed(() => {
    const list = this.reviews();
    return list.length ? list.reduce((s, r) => s + r.rating, 0) / list.length : null;
  });

  /** Répartition des notes (histogramme 5★ ... 1★). */
  protected readonly distribution = computed(() =>
    [5, 4, 3, 2, 1].map((stars) => {
      const count = this.reviews().filter((r) => r.rating === stars).length;
      return { stars, count, percent: this.reviews().length ? (count / this.reviews().length) * 100 : 0 };
    }),
  );

  /** La critique de l'utilisateur connecté (s'il en a écrit une). */
  protected readonly myReview = computed(() => {
    const user = this.auth.currentUser();
    return user ? (this.reviews().find((r) => r.userId === user.id) ?? null) : null;
  });

  /** Statut du film dans la bibliothèque (lu depuis le service partagé). */
  protected readonly status = computed<EntryStatus | null>(() => {
    const film = this.film();
    this.library.entries(); // dépendance explicite : recalcul quand la bibliothèque change
    return film ? this.library.statusOf(film.id) : null;
  });

  ngOnInit(): void {
    /**
     * paramMap est un Observable : si on navigue de /films/3 vers /films/7
     * (lien "Films similaires"), Angular RÉUTILISE le même composant ; il faut
     * donc réagir à chaque nouvel id, pas seulement au premier.
     * switchMap annule le chargement précédent si l'id change entre-temps.
     */
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        switchMap((id) => {
          this.loading.set(true);
          this.notFound.set(false);
          this.editing.set(null);
          return forkJoin({ film: this.filmService.getById(id), reviews: this.reviewService.getByFilm(id) });
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ film, reviews }) => {
          this.film.set(film);
          this.reviews.set(reviews);
          this.loading.set(false);
          this.titleService.setTitle(`${film.title} (${film.year}) — CinéTrack`);
          this.recoService.similarTo(film).subscribe((list) => this.similar.set(list));
        },
        // json-server renvoie 404 si l'id n'existe pas
        error: () => {
          this.loading.set(false);
          this.notFound.set(true);
        },
      });
  }

  /** Événement (submitted) émis par <app-review-form>. */
  protected onReviewSubmitted(draft: ReviewDraft): void {
    const film = this.film();
    if (!film) return;
    this.saving.set(true);
    const editing = this.editing();
    const request = editing
      ? this.reviewService.update(editing.id, draft)
      : this.reviewService.create(film.id, draft);

    request.subscribe({
      next: () => {
        this.toast.success(editing ? 'Critique mise à jour.' : 'Merci pour votre critique !');
        this.saving.set(false);
        this.editing.set(null);
        this.reviewForm?.reset();
        // Écrire une critique implique d'avoir vu le film
        this.library.setStatus(film.id, 'watched').subscribe();
        this.reloadReviews(film.id);
      },
      error: (err: Error) => {
        this.saving.set(false);
        this.toast.error(err.message || "Impossible d'enregistrer la critique.");
      },
    });
  }

  protected onEditReview(review: Review): void {
    this.editing.set(review);
    // Fait défiler jusqu'au formulaire
    setTimeout(() => document.getElementById('review-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }

  protected onDeleteReview(review: Review): void {
    if (!confirm('Supprimer définitivement cette critique ?')) return;
    this.reviewService.delete(review.id).subscribe(() => {
      this.toast.info('Critique supprimée.');
      this.reloadReviews(review.filmId);
    });
  }

  /** Boutons "Watchlist" / "Vu" / "Retirer" de la fiche. */
  protected setStatus(status: EntryStatus | null): void {
    const film = this.film();
    if (!film) return;
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/connexion'], { queryParams: { returnUrl: this.router.url } });
      return;
    }
    // Observable<unknown> : les deux requêtes n'ont pas le même type de retour
    const request: Observable<unknown> = status ? this.library.setStatus(film.id, status) : this.library.remove(film.id);
    request.subscribe(() =>
      this.toast.success(
        status === 'watchlist' ? 'Ajouté à votre watchlist.' : status === 'watched' ? 'Marqué comme vu.' : 'Retiré de votre bibliothèque.',
      ),
    );
  }

  private reloadReviews(filmId: number): void {
    this.reviewService.getByFilm(filmId).subscribe((reviews) => this.reviews.set(reviews));
  }
}
