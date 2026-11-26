import { Directive, HostBinding, Input } from '@angular/core';

/**
 * DIRECTIVE D'ATTRIBUT PERSONNALISÉE : colore un élément selon une note.
 * Usage : <span [appRatingColor]="review.rating">4/5</span>
 *   >= 4 : vert   |   3 : ambre   |   <= 2 : rouge   |   pas de note : gris
 *
 * @HostBinding lie une propriété de la directive à une propriété de l'élément hôte
 * (ici son style CSS "color").
 */
@Directive({ selector: '[appRatingColor]' })
export class RatingColorDirective {
  @Input() appRatingColor: number | null | undefined = null;

  @HostBinding('style.color')
  get color(): string {
    const r = this.appRatingColor;
    if (r == null) return '#9ca3af';
    if (r >= 4) return '#34d399';
    if (r >= 3) return '#fbbf24';
    return '#f87171';
  }

  @HostBinding('style.fontWeight') readonly fontWeight = '600';
}
