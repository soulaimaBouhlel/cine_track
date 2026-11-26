import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { NgClass } from '@angular/common';

/**
 * COMPOSANT ENFANT réutilisable : 5 étoiles.
 *
 * - En lecture seule ([readonly]="true") : affiche une note (moyenne d'un film).
 * - En mode saisie : l'utilisateur clique sur une étoile et le composant PRÉVIENT
 *   son parent avec l'événement (ratingChange).
 *
 * Communication parent <-> enfant :
 *   @Input()  = données qui DESCENDENT du parent vers l'enfant
 *   @Output() = événements qui REMONTENT de l'enfant vers le parent
 *
 * Exemple dans ReviewFormComponent :
 *   <app-star-rating [rating]="ratingValue" (ratingChange)="onRating($event)" />
 */
@Component({
  selector: 'app-star-rating',
  imports: [NgClass],
  templateUrl: './star-rating.component.html',
})
export class StarRatingComponent {
  /** Note affichée (peut être décimale, ex. 4.3, en lecture seule). */
  @Input() rating: number | null = 0;
  @Input() readonly = false;
  @Input() size: 'sm' | 'md' | 'lg' = 'md';

  /** Émet la nouvelle note (1 à 5) quand l'utilisateur clique. */
  @Output() ratingChange = new EventEmitter<number>();

  /** Étoile survolée (aperçu avant le clic). État interne => signal. */
  protected readonly hovered = signal(0);
  protected readonly stars = [1, 2, 3, 4, 5];

  /** Classes Tailwind selon la taille demandée (utilisé avec [ngClass]). */
  protected get sizeClass(): string {
    return { sm: 'text-sm', md: 'text-xl', lg: 'text-3xl' }[this.size];
  }

  /** Une étoile est "pleine" si son numéro <= note survolée (ou note actuelle). */
  protected isFilled(star: number): boolean {
    const value = this.hovered() || this.rating || 0;
    return star <= Math.round(value);
  }

  protected select(star: number): void {
    if (this.readonly) return;
    this.ratingChange.emit(star); // => déclenche (ratingChange)="..." chez le parent
  }

  protected hover(star: number): void {
    if (!this.readonly) this.hovered.set(star);
  }
}
