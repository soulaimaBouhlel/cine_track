import { Component, inject } from '@angular/core';
import { NgClass } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

/**
 * Affiche les notifications du ToastService (placé une seule fois dans app.html).
 * Il LIT le signal `toasts` du service partagé : dès qu'un autre composant
 * appelle toast.success(...), la liste se met à jour ici.
 */
@Component({
  selector: 'app-toast-container',
  imports: [NgClass],
  template: `
    <div class="pointer-events-none fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur"
             [ngClass]="{
               'border-mint-500/50 bg-mint-500/15 text-mint-400': toast.type === 'success',
               'border-red-500/50 bg-red-500/15 text-red-300': toast.type === 'error',
               'border-sky-500/50 bg-sky-500/15 text-sky-300': toast.type === 'info'
             }" role="status">
          <span class="flex-1">{{ toast.message }}</span>
          <button type="button" class="opacity-70 hover:opacity-100" (click)="toastService.dismiss(toast.id)" aria-label="Fermer">✕</button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}
