import { Component, inject, signal } from '@angular/core';
import { SlicePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { concatMap, from, of, switchMap, toArray } from 'rxjs';
import { FilmService } from '../../core/services/film.service';
import { TmdbSearchResult, TmdbService } from '../../core/services/tmdb.service';
import { ToastService } from '../../core/services/toast.service';
import { SearchBarComponent } from '../../shared/components/search-bar/search-bar.component';
import { PosterFallbackDirective } from '../../shared/directives/poster-fallback.directive';
import { TruncatePipe } from '../../shared/pipes/truncate.pipe';

/**
 * IMPORT DEPUIS TMDB (API externe) vers json-server (notre API).
 *  1. Recherche sur TMDB (GET api.themoviedb.org/3/search/movie)
 *  2. Clic sur "Importer" : détail TMDB -> conversion -> POST /films sur json-server
 *  3. Bonus : récupérer les vraies affiches des films déjà présents (PATCH /films/:id)
 */
@Component({
  selector: 'app-tmdb-import',
  imports: [RouterLink, SlicePipe, SearchBarComponent, PosterFallbackDirective, TruncatePipe],
  templateUrl: './tmdb-import.component.html',
})
export class TmdbImportComponent {
  protected readonly tmdb = inject(TmdbService);
  private readonly filmService = inject(FilmService);
  private readonly toast = inject(ToastService);

  protected readonly results = signal<TmdbSearchResult[]>([]);
  protected readonly searching = signal(false);
  /** Ids TMDB en cours d'import ou déjà importés (pour désactiver le bouton). */
  protected readonly importing = signal<Set<number>>(new Set());
  protected readonly imported = signal<Set<number>>(new Set());
  protected readonly syncing = signal(false);

  protected onSearch(query: string): void {
    if (!query) {
      this.results.set([]);
      return;
    }
    this.searching.set(true);
    this.tmdb.search(query).subscribe({
      next: (results) => {
        this.results.set(results);
        this.searching.set(false);
      },
      error: () => {
        this.searching.set(false);
        this.toast.error('Recherche TMDB impossible (clé invalide ?).');
      },
    });
  }

  protected importFilm(result: TmdbSearchResult): void {
    this.importing.update((s) => new Set(s).add(result.id));
    this.filmService
      .findByTmdbId(result.id)
      .pipe(
        // Si le film existe déjà, on ne le recrée pas
        switchMap((existing) => (existing ? of(existing) : this.tmdb.getAsFilm(result.id).pipe(switchMap((f) => this.filmService.create(f))))),
      )
      .subscribe({
        next: (film) => {
          this.imported.update((s) => new Set(s).add(result.id));
          this.toast.success(`« ${film.title} » est dans le catalogue.`);
        },
        error: () => this.toast.error("L'import a échoué."),
        complete: () => this.importing.update((s) => { const n = new Set(s); n.delete(result.id); return n; }),
      });
  }

  /**
   * Pour chaque film du catalogue avec un tmdbId mais sans affiche : on demande
   * le détail à TMDB puis on enregistre posterUrl. concatMap = une requête après
   * l'autre (on ne bombarde pas l'API de 40 requêtes simultanées).
   */
  protected syncPosters(): void {
    this.syncing.set(true);
    this.filmService
      .getAll()
      .pipe(
        switchMap((films) => from(films.filter((f) => f.tmdbId && !f.posterUrl))),
        concatMap((film) =>
          this.tmdb.getAsFilm(film.tmdbId!).pipe(switchMap((t) => this.filmService.update(film.id, { posterUrl: t.posterUrl }))),
        ),
        toArray(),
      )
      .subscribe({
        next: (updated) => {
          this.syncing.set(false);
          this.toast.success(`${updated.length} affiche(s) récupérée(s) depuis TMDB.`);
        },
        error: () => {
          this.syncing.set(false);
          this.toast.error('Synchronisation interrompue.');
        },
      });
  }
}
