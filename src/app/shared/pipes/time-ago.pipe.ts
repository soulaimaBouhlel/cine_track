import { Pipe, PipeTransform } from '@angular/core';

/**
 * PIPE PERSONNALISÉ : date relative en français.
 *   {{ review.createdAt | timeAgo }}  => "il y a 3 jours"
 *
 * Le 2e paramètre `now` sert uniquement aux tests unitaires (date fixe).
 */
@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(value: string | Date | null | undefined, now: Date = new Date()): string {
    if (!value) return '';
    const date = typeof value === 'string' ? new Date(value) : value;
    const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
    if (seconds < 60) return "à l'instant";

    // Du plus grand au plus petit : on prend la première unité qui "rentre"
    const units: [number, string, string][] = [
      [365 * 24 * 3600, 'an', 'ans'],
      [30 * 24 * 3600, 'mois', 'mois'],
      [7 * 24 * 3600, 'semaine', 'semaines'],
      [24 * 3600, 'jour', 'jours'],
      [3600, 'heure', 'heures'],
      [60, 'minute', 'minutes'],
    ];
    for (const [size, singular, plural] of units) {
      const count = Math.floor(seconds / size);
      if (count >= 1) return `il y a ${count} ${count > 1 ? plural : singular}`;
    }
    return "à l'instant";
  }
}
