import { Component, OnInit, inject, signal } from '@angular/core';
import { PercentPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RecommendationResult } from '../../core/models/recommendation.model';
import { AuthService } from '../../core/services/auth.service';
import { FilmActionsService } from '../../core/services/film-actions.service';
import { LibraryService } from '../../core/services/library.service';
import { RecommendationService } from '../../core/services/recommendation.service';
import { FilmService } from '../../core/services/film.service';
import { TmdbSearchResult, TmdbService } from '../../core/services/tmdb.service';
import { FilmCardComponent } from '../../shared/components/film-card/film-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PosterFallbackDirective } from '../../shared/directives/poster-fallback.directive';

/**
 * RECOMMANDATIONS personnalisées.
 *  1. Moteur local (RecommendationService) : toujours disponible.
 *  2. Suggestions TMDB (/movie/{id}/recommendations) : si une clé est configurée,
 *     à partir du film que l'utilisateur a le mieux noté.
 */
@Component({
  selector: 'app-recommendations',
  imports: [RouterLink, PercentPipe, FilmCardComponent, EmptyStateComponent, PosterFallbackDirective],
  templateUrl: './recommendations.component.html',
})
export class RecommendationsComponent implements OnInit {
  private readonly recoService = inject(RecommendationService);
  private readonly filmService = inject(FilmService);
  protected readonly auth = inject(AuthService);
  protected readonly library = inject(LibraryService);
  protected readonly actions = inject(FilmActionsService);
  protected readonly tmdb = inject(TmdbService);

  protected readonly result = signal<RecommendationResult | null>(null);
  protected readonly loading = signal(true);
  protected readonly tmdbSuggestions = signal<TmdbSearchResult[]>([]);
  protected readonly tmdbSource = signal('');

  ngOnInit(): void {
    this.refresh();
  }

  /** Recalcule (bouton "Actualiser" après avoir noté de nouveaux films). */
  protected refresh(): void {
    const user = this.auth.currentUser();
    if (!user) return;
    this.loading.set(true);
    this.recoService.recommendFor(user.id, 12).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
    if (this.tmdb.isEnabled) this.loadTmdbSuggestions(user.id);
  }

  /** Taille de la barre d'un goût, relative au goût le plus fort. */
  protected tasteWidth(weight: number): number {
    const max = this.result()?.topTastes[0]?.weight ?? 1;
    return Math.max(8, (weight / max) * 100);
  }

  private loadTmdbSuggestions(userId: number): void {
    // Film le mieux noté par l'utilisateur ET qui possède un identifiant TMDB
    this.filmService.getAll().subscribe((films) => {
      this.recoService.topRatedFilmOf(userId, films).subscribe((film) => {
        if (!film?.tmdbId) return;
        this.tmdbSource.set(film.title);
        this.tmdb.recommendations(film.tmdbId).subscribe({
          next: (list) => this.tmdbSuggestions.set(list),
          error: () => this.tmdbSuggestions.set([]),
        });
      });
    });
  }
}
