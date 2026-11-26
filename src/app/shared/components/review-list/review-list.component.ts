import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Review } from '../../../core/models/review.model';
import { ReviewItemComponent } from '../review-item/review-item.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

/**
 * Liste de critiques : reçoit le tableau du parent et crée un <app-review-item>
 * par critique. Elle RELAIE les événements de ses enfants vers son parent
 * (ReviewItem -> ReviewList -> FilmDetailPage) : c'est la remontée d'événements
 * à travers plusieurs niveaux d'imbrication.
 */
@Component({
  selector: 'app-review-list',
  imports: [ReviewItemComponent, EmptyStateComponent],
  template: `
    @if (reviews.length === 0) {
      <app-empty-state icon="✍️" title="Aucune critique pour l'instant" [message]="emptyMessage" />
    } @else {
      <div class="card px-4">
        @for (review of reviews; track review.id) {
          <app-review-item [review]="review" [showFilm]="showFilm"
                           [canEdit]="review.userId === currentUserId"
                           (edit)="edit.emit($event)" (delete)="delete.emit($event)" />
        }
      </div>
    }
  `,
})
export class ReviewListComponent {
  @Input() reviews: Review[] = [];
  @Input() currentUserId: number | null = null;
  @Input() showFilm = false;
  @Input() emptyMessage = 'Soyez le premier à donner votre avis.';

  @Output() edit = new EventEmitter<Review>();
  @Output() delete = new EventEmitter<Review>();
}
