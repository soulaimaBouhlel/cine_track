import { Component, Input } from '@angular/core';

/**
 * Message affiché quand une liste est vide.
 * <ng-content> = PROJECTION DE CONTENU : le parent peut glisser son propre HTML
 * (ex. un bouton) à l'intérieur de <app-empty-state>...</app-empty-state>.
 */
@Component({
  selector: 'app-empty-state',
  template: `
    <div class="card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <span class="text-4xl" aria-hidden="true">{{ icon }}</span>
      <h3 class="font-display text-lg font-semibold">{{ title }}</h3>
      @if (message) {
        <p class="max-w-md text-sm text-ink-400">{{ message }}</p>
      }
      <ng-content />
    </div>
  `,
})
export class EmptyStateComponent {
  @Input() icon = '🎬';
  @Input({ required: true }) title = '';
  @Input() message = '';
}
