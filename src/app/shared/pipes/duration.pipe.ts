import { Pipe, PipeTransform } from '@angular/core';

/**
 * PIPE PERSONNALISÉ : convertit une durée en minutes en texte lisible.
 *   {{ 148 | duration }}          => "2 h 28 min"
 *   {{ 148 | duration:'short' }}  => "2h28"
 *
 * Un pipe transforme une valeur POUR L'AFFICHAGE, sans modifier la donnée.
 * Il est "pur" par défaut : Angular ne le recalcule que si l'entrée change.
 */
@Pipe({ name: 'duration' })
export class DurationPipe implements PipeTransform {
  transform(minutes: number | null | undefined, format: 'long' | 'short' = 'long'): string {
    if (minutes == null || minutes <= 0) return '—';
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (format === 'short') return h ? `${h}h${m.toString().padStart(2, '0')}` : `${m} min`;
    if (h === 0) return `${m} min`;
    return m === 0 ? `${h} h` : `${h} h ${m} min`;
  }
}
