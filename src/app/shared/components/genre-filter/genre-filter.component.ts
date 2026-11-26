import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NgClass } from '@angular/common';

/**
 * Filtre par genre sous forme de "chips" cliquables.
 * Parent : FilmListComponent. Le genre choisi REMONTE via (selectedChange).
 * Cliquer sur le genre déjà sélectionné le désélectionne (=> "Tous").
 */
@Component({
  selector: 'app-genre-filter',
  imports: [NgClass],
  template: `
    <div class="flex flex-wrap gap-2" role="group" aria-label="Filtrer par genre">
      <button type="button" class="chip" (click)="selectedChange.emit('')"
              [ngClass]="!selected ? activeClass : idleClass">Tous</button>
      @for (genre of genres; track genre) {
        <button type="button" class="chip" (click)="toggle(genre)"
                [ngClass]="genre === selected ? activeClass : idleClass"
                [attr.aria-pressed]="genre === selected">{{ genre }}</button>
      }
    </div>
  `,
})
export class GenreFilterComponent {
  @Input() genres: readonly string[] = [];
  @Input() selected = '';
  @Output() selectedChange = new EventEmitter<string>();

  protected readonly activeClass = 'border-brand-500 bg-brand-500 text-ink-950';
  protected readonly idleClass = 'border-ink-600 text-ink-200 hover:border-brand-400 hover:text-brand-300';

  protected toggle(genre: string): void {
    this.selectedChange.emit(genre === this.selected ? '' : genre);
  }
}
