import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Page 404 : affichée par la route joker '**'. */
@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="mx-auto flex max-w-lg flex-col items-center gap-4 py-20 text-center">
      <p class="font-display text-7xl font-bold text-brand-500">404</p>
      <h1 class="font-display text-2xl font-semibold">Cette bobine est introuvable</h1>
      <p class="text-ink-400">La page demandée n'existe pas ou a été déplacée.</p>
      <a routerLink="/" class="btn-primary">Retour à l'accueil</a>
    </section>
  `,
})
export class NotFoundComponent {}
