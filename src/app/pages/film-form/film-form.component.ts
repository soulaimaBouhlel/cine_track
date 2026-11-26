import { ChangeDetectorRef, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Film, GENRES } from '../../core/models/film.model';
import { FilmService } from '../../core/services/film.service';
import { ToastService } from '../../core/services/toast.service';
import { TmdbService } from '../../core/services/tmdb.service';
import { FilmCardComponent } from '../../shared/components/film-card/film-card.component';
import { minSelectedValidator, noWhitespaceValidator } from '../../shared/validators/custom-validators';

/** Année du film le plus ancien connu (Roundhay Garden Scene, 1888). */
const FIRST_FILM_YEAR = 1888;

/**
 * AJOUT / MODIFICATION d'un film (même composant pour 2 routes) :
 *   /films/nouveau        => création (POST)
 *   /films/:id/modifier   => modification (PATCH), formulaire pré-rempli
 *
 * Particularités :
 *  - les genres sont un FormGroup de cases à cocher { Action: true, Drame: false, ... }
 *    validé par minSelectedValidator (au moins 1 genre)
 *  - un APERÇU en direct réutilise <app-film-card> avec les valeurs du formulaire
 */
@Component({
  selector: 'app-film-form',
  imports: [ReactiveFormsModule, RouterLink, FilmCardComponent],
  templateUrl: './film-form.component.html',
})
export class FilmFormComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly filmService = inject(FilmService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly tmdb = inject(TmdbService);

  protected readonly genres = GENRES;
  protected readonly maxYear = new Date().getFullYear() + 2;
  protected readonly editId = signal<number | null>(null);
  protected readonly saving = signal(false);

  /** Un FormControl<boolean> par genre, construit dynamiquement à partir de la liste. */
  private readonly genreGroup = new FormGroup(
    Object.fromEntries(GENRES.map((g) => [g, new FormControl(false, { nonNullable: true })])) as Record<string, FormControl<boolean>>,
    { validators: minSelectedValidator(1) },
  );

  readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(120), noWhitespaceValidator()]],
    originalTitle: [''],
    year: [new Date().getFullYear(), [Validators.required, Validators.min(FIRST_FILM_YEAR), Validators.max(this.maxYear)]],
    director: ['', [Validators.required, noWhitespaceValidator()]],
    runtime: [100, [Validators.required, Validators.min(1), Validators.max(600)]],
    genres: this.genreGroup,
    synopsis: ['', [Validators.required, Validators.minLength(20), Validators.maxLength(600)]],
    // pattern : URL web (http/https), chemin TMDB ("/abc.jpg") ou fichier local
    // ("posters/film.jpg") se terminant par une extension d'image (champ optionnel)
    posterUrl: ['', Validators.pattern(/^(https?:\/\/\S+|\/?[\w\-./]+\.(jpe?g|png|webp|gif|svg))$/i)],
  });

  get c() {
    return this.form.controls;
  }

  /**
   * toSignal() transforme l'Observable valueChanges en signal => l'aperçu
   * (computed) se met à jour à chaque frappe.
   */
  private readonly formValue = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  protected readonly preview = computed<Film>(() => {
    this.formValue(); // dépendance : recalcul à chaque modification du formulaire
    const v = this.form.getRawValue();
    return {
      id: this.editId() ?? 0,
      title: v.title || 'Titre du film',
      originalTitle: v.originalTitle,
      year: v.year,
      director: v.director || 'Réalisateur',
      genres: this.selectedGenres(),
      runtime: v.runtime,
      synopsis: v.synopsis,
      posterUrl: v.posterUrl,
    };
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (id) {
      this.editId.set(id);
      this.filmService.getById(id).subscribe({
        next: (film) => this.fillForm(film),
        error: () => {
          this.toast.error('Film introuvable.');
          this.router.navigate(['/films']);
        },
      });
    }
    this.form.statusChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.cdr.markForCheck());
  }

  protected selectedGenres(): string[] {
    return GENRES.filter((g) => this.genreGroup.controls[g].value);
  }

  protected onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error('Le formulaire contient des erreurs.');
      return;
    }
    const v = this.form.getRawValue();
    const payload: Omit<Film, 'id'> = {
      title: v.title.trim(),
      originalTitle: v.originalTitle.trim() || v.title.trim(),
      year: v.year,
      director: v.director.trim(),
      runtime: v.runtime,
      genres: this.selectedGenres(),
      synopsis: v.synopsis.trim(),
      posterUrl: v.posterUrl.trim(),
    };
    this.saving.set(true);
    const id = this.editId();
    const request = id ? this.filmService.update(id, payload) : this.filmService.create({ ...payload, tmdbId: null });
    request.subscribe({
      next: (film) => {
        this.toast.success(id ? 'Fiche mise à jour.' : `« ${film.title} » a été ajouté au catalogue.`);
        this.router.navigate(['/films', film.id]);
      },
      error: () => {
        this.saving.set(false);
        this.toast.error("Impossible d'enregistrer le film.");
      },
    });
  }

  /** patchValue : remplit les champs fournis (contrairement à setValue qui exige tout). */
  private fillForm(film: Film): void {
    this.form.patchValue({
      title: film.title,
      originalTitle: film.originalTitle ?? '',
      year: film.year,
      director: film.director,
      runtime: film.runtime,
      synopsis: film.synopsis,
      posterUrl: film.posterUrl,
      genres: Object.fromEntries(GENRES.map((g) => [g, film.genres.includes(g)])),
    });
  }
}
