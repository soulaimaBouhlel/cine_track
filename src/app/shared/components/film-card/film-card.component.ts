import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgClass, NgStyle } from '@angular/common';
import { RouterLink } from '@angular/router';
import { EntryStatus } from '../../../core/models/entry.model';
import { Film, FilmWithStats } from '../../../core/models/film.model';
import { DurationPipe } from '../../pipes/duration.pipe';
import { TruncatePipe } from '../../pipes/truncate.pipe';
import { PosterFallbackDirective } from '../../directives/poster-fallback.directive';
import { RatingColorDirective } from '../../directives/rating-color.directive';
import { StarRatingComponent } from '../star-rating/star-rating.component';

/**
 * Carte d'un film (affiche + titre + note + boutons).
 * Utilisée PARTOUT : Accueil, Catalogue, Profil, Recommandations, Aperçu du formulaire...
 *
 * C'est un composant "présentationnel" (ou "dumb component") :
 *  - il reçoit tout ce qu'il affiche via @Input()
 *  - il ne fait aucun appel HTTP : il signale les clics au parent via @Output()
 *  - c'est le parent (la page) qui décide quoi faire (appeler LibraryService...)
 * => le même composant peut être réutilisé dans des contextes différents.
 *
 * Composants imbriqués : FilmCard contient lui-même <app-star-rating>.
 */
@Component({
  selector: 'app-film-card',
  imports: [RouterLink, NgClass, NgStyle, DurationPipe, TruncatePipe, PosterFallbackDirective, RatingColorDirective, StarRatingComponent],
  templateUrl: './film-card.component.html',
})
export class FilmCardComponent {
  /** `required: true` => erreur de compilation si le parent oublie [film]. */
  @Input({ required: true }) film!: Film | FilmWithStats;
  /** Statut dans la bibliothèque de l'utilisateur connecté. */
  @Input() status: EntryStatus | null = null;
  /** Afficher les boutons d'action (faux dans l'aperçu du formulaire). */
  @Input() showActions = true;
  /** Score de recommandation (0..1) : affiche une barre si fourni. */
  @Input() score: number | null = null;
  /** Raisons de la recommandation ("Science-fiction", "Christopher Nolan"...). */
  @Input() reasons: string[] = [];

  @Output() watchlistToggle = new EventEmitter<Film>();
  @Output() markWatched = new EventEmitter<Film>();

  /** "Type guard" : le film a-t-il des statistiques (note moyenne) ? */
  protected get stats(): FilmWithStats | null {
    return 'averageRating' in this.film ? (this.film as FilmWithStats) : null;
  }
}
