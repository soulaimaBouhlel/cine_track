import { Pipe, PipeTransform } from '@angular/core';

/**
 * PIPE PERSONNALISÉ : raccourcit un texte sans couper un mot en deux.
 *   {{ film.synopsis | truncate:100 }}  => "Un voleur spécialisé dans…"
 */
@Pipe({ name: 'truncate' })
export class TruncatePipe implements PipeTransform {
  transform(text: string | null | undefined, limit = 120, suffix = '…'): string {
    if (!text) return '';
    if (text.length <= limit) return text;
    const cut = text.slice(0, limit);
    const lastSpace = cut.lastIndexOf(' ');
    // On coupe au dernier espace pour ne pas laisser un mot à moitié
    return (lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd() + suffix;
  }
}
