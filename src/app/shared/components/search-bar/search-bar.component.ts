import { Component, DestroyRef, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

/**
 * Barre de recherche avec "debounce" (RxJS).
 *
 * Au lieu d'émettre à chaque touche (une requête HTTP par lettre !), on attend
 * que l'utilisateur ait arrêté de taper pendant 300 ms :
 *   frappe -> Subject -> debounceTime(300) -> distinctUntilChanged() -> (search)
 *
 * Formulaire "template-driven" : [(ngModel)] = liaison bidirectionnelle
 * (le champ met à jour `term` ET `term` met à jour le champ).
 */
@Component({
  selector: 'app-search-bar',
  imports: [FormsModule],
  template: `
    <label class="relative block">
      <span class="sr-only">{{ placeholder }}</span>
      <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" aria-hidden="true">⌕</span>
      <input type="search" class="input pl-9" [placeholder]="placeholder"
             [(ngModel)]="term" (ngModelChange)="input$.next($event)" name="search" autocomplete="off" />
    </label>
  `,
})
export class SearchBarComponent implements OnInit {
  @Input() placeholder = 'Rechercher...';
  /** Valeur initiale (ex. venant de l'URL ?q=...). */
  @Input() term = '';
  @Output() search = new EventEmitter<string>();

  /** Un Subject est un Observable dans lequel on peut "pousser" des valeurs. */
  protected readonly input$ = new Subject<string>();
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.input$
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        // Se désabonne automatiquement quand le composant est détruit (évite les fuites mémoire)
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((value) => this.search.emit(value.trim()));
  }
}
