import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FilmWithStats, GENRES } from '../../core/models/film.model';
import { FilmActionsService } from '../../core/services/film-actions.service';
import { FilmService, FilmSort } from '../../core/services/film.service';
import { LibraryService } from '../../core/services/library.service';
import { AuthService } from '../../core/services/auth.service';
import { TmdbService } from '../../core/services/tmdb.service';
import { FilmCardComponent } from '../../shared/components/film-card/film-card.component';
import { GenreFilterComponent } from '../../shared/components/genre-filter/genre-filter.component';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

/**
 * CATALOGUE : recherche + filtre par genre + tri.
 *
 * Les filtres sont stockés dans l'URL (query params) : /films?q=nolan&genre=Drame&tri=rating
 *  => on peut partager le lien, utiliser le bouton "Précédent" du navigateur,
 *     et la page se recharge avec les mêmes filtres.
 * L'URL est la "source de vérité" : on change l'URL, puis on écoute ses changements.
 */
@Component({
  selector: 'app-film-list',
  imports: [FormsModule, RouterLink, FilmCardComponent, GenreFilterComponent, SearchBarComponent, EmptyStateComponent],
  templateUrl: './film-list.component.html',
})
export class FilmListComponent implements OnInit {
  private readonly filmService = inject(FilmService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly library = inject(LibraryService);
  protected readonly actions = inject(FilmActionsService);
  protected readonly auth = inject(AuthService);
  protected readonly tmdb = inject(TmdbService);

  protected readonly genres = GENRES;
  protected readonly sortOptions: { value: FilmSort; label: string }[] = [
    { value: 'title', label: 'Titre (A → Z)' },
    { value: 'year-desc', label: 'Plus récents' },
    { value: 'year-asc', label: 'Plus anciens' },
    { value: 'rating', label: 'Mieux notés' },
  ];

  protected readonly films = signal<FilmWithStats[]>([]);
  protected readonly loading = signal(true);
  protected readonly search = signal('');
  protected readonly genre = signal('');
  /** Valeur liée au <select> par [(ngModel)]. */
  protected sort: FilmSort = 'title';

  ngOnInit(): void {
    // queryParamMap est un Observable : il émet à chaque changement de l'URL
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.search.set(params.get('q') ?? '');
      this.genre.set(params.get('genre') ?? '');
      this.sort = (params.get('tri') as FilmSort) ?? 'title';
      this.load();
    });
  }

  /** Met à jour l'URL (sans recharger la page). `merge` garde les autres paramètres. */
  protected updateFilters(changes: { q?: string; genre?: string; tri?: string }): void {
    this.router.navigate([], {
      relativeTo: this.route,
      // une valeur vide => null => le paramètre disparaît de l'URL
      queryParams: Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, v || null])),
      queryParamsHandling: 'merge',
    });
  }

  protected resetFilters(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  private load(): void {
    this.loading.set(true);
    this.filmService
      .getAllWithStats({ search: this.search(), genre: this.genre(), sort: this.sort })
      .subscribe({
        next: (films) => {
          this.films.set(films);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
