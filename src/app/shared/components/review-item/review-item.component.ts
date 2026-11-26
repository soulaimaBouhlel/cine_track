import { Component, EventEmitter, Input, Output, signal } from '@angular/core';
import { DatePipe, SlicePipe, UpperCasePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Review } from '../../../core/models/review.model';
import { TimeAgoPipe } from '../../pipes/time-ago.pipe';
import { RatingColorDirective } from '../../directives/rating-color.directive';
import { StarRatingComponent } from '../star-rating/star-rating.component';

/**
 * Une critique. Niveau le plus bas de l'imbrication :
 *   FilmDetailPage > ReviewList > ReviewItem > StarRating
 */
@Component({
  selector: 'app-review-item',
  imports: [RouterLink, DatePipe, SlicePipe, UpperCasePipe, TimeAgoPipe, RatingColorDirective, StarRatingComponent],
  templateUrl: './review-item.component.html',
})
export class ReviewItemComponent {
  @Input({ required: true }) review!: Review;
  /** true si la critique appartient à l'utilisateur connecté (boutons modifier/supprimer). */
  @Input() canEdit = false;
  /** Affiche le film concerné (page Profil) au lieu de l'auteur (page Film). */
  @Input() showFilm = false;

  @Output() edit = new EventEmitter<Review>();
  @Output() delete = new EventEmitter<Review>();

  /** Le lecteur a cliqué sur "Afficher le spoiler". */
  protected readonly spoilerRevealed = signal(false);
}
