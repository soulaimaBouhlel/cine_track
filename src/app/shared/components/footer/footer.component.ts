import { Component } from '@angular/core';
import { DatePipe } from '@angular/common';

/** Pied de page. Mention TMDB obligatoire si l'on utilise leurs données. */
@Component({
  selector: 'app-footer',
  imports: [DatePipe],
  template: `
    <footer class="mt-16 border-t border-ink-800 py-8 text-center text-xs text-ink-400">
      <p>CinéTrack © {{ today | date:'yyyy' }} — projet Framework Frontend (Angular · Tailwind · json-server).</p>
      <p class="mt-1">Données de films optionnelles fournies par <a href="https://www.themoviedb.org" target="_blank" rel="noopener" class="text-sky-400 hover:underline">TMDB</a>. Ce produit utilise l'API TMDB mais n'est ni approuvé ni certifié par TMDB.</p>
    </footer>
  `,
})
export class FooterComponent {
  protected readonly today = new Date();
}
