import { Component, EventEmitter, Input, OnChanges, Output, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ReviewDraft } from '../../../core/models/review.model';
import { noWhitespaceValidator } from '../../validators/custom-validators';
import { StarRatingComponent } from '../star-rating/star-rating.component';

/**
 * Formulaire RÉACTIF de critique (création ET modification).
 *
 * Formulaire réactif = le modèle du formulaire est déclaré dans le TypeScript
 * (FormGroup / FormControl + validateurs), puis relié au HTML avec
 * [formGroup] et formControlName. Avantages : validation testable, typage fort.
 *
 * Le composant ne fait PAS l'appel HTTP : il émet (submitted) avec les données
 * et c'est la page parente qui appelle ReviewService.
 */
@Component({
  selector: 'app-review-form',
  imports: [ReactiveFormsModule, StarRatingComponent],
  templateUrl: './review-form.component.html',
})
export class ReviewFormComponent implements OnChanges {
  /** NonNullableFormBuilder : reset() remet les valeurs initiales au lieu de null. */
  private readonly fb = inject(NonNullableFormBuilder);

  /** Critique existante à modifier (null = création). */
  @Input() initial: ReviewDraft | null = null;
  /** Le parent indique qu'une requête est en cours (désactive le bouton). */
  @Input() saving = false;

  @Output() submitted = new EventEmitter<ReviewDraft>();
  @Output() cancelled = new EventEmitter<void>();

  readonly maxLength = 1000;

  /**
   * Déclaration du formulaire : [valeur initiale, validateurs].
   * Validateurs PRÉDÉFINIS : required, min, max, minLength, maxLength.
   * Validateur PERSONNALISÉ : noWhitespaceValidator (refuse "     ").
   */
  readonly form = this.fb.group({
    rating: [0, [Validators.required, Validators.min(1), Validators.max(5)]],
    text: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(this.maxLength), noWhitespaceValidator()]],
    spoiler: [false],
  });

  /** Raccourci pour le template : form.controls.text => c.text */
  get c() {
    return this.form.controls;
  }

  /** Quand le parent passe une critique à modifier, on pré-remplit le formulaire. */
  ngOnChanges(): void {
    if (this.initial) {
      // On ne copie que les 3 champs du formulaire (l'objet peut en contenir d'autres)
      const { rating, text, spoiler } = this.initial;
      this.form.setValue({ rating, text, spoiler });
    } else {
      this.form.reset();
    }
  }

  /** Appelé par <app-star-rating (ratingChange)>. */
  setRating(value: number): void {
    this.c.rating.setValue(value);
    this.c.rating.markAsTouched();
  }

  onSubmit(): void {
    if (this.form.invalid) {
      // Affiche toutes les erreurs d'un coup si l'utilisateur clique trop tôt
      this.form.markAllAsTouched();
      return;
    }
    // getRawValue() renvoie un objet typé { rating, text, spoiler }
    const value = this.form.getRawValue();
    this.submitted.emit({ ...value, text: value.text.trim() });
  }

  /** Remet le formulaire à zéro (appelé par le parent après un envoi réussi). */
  reset(): void {
    this.form.reset();
  }
}
