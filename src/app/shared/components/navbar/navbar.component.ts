import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { UpperCasePipe, SlicePipe } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { LibraryService } from '../../../core/services/library.service';
import { ToastService } from '../../../core/services/toast.service';

/**
 * Barre de navigation. Elle lit TROIS services partagés :
 *  - AuthService    : afficher "Connexion" ou le menu utilisateur
 *  - LibraryService : badge avec le nombre de films dans la watchlist
 *  - ToastService   : message "À bientôt" à la déconnexion
 */
@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, UpperCasePipe, SlicePipe],
  templateUrl: './navbar.component.html',
})
export class NavbarComponent {
  protected readonly auth = inject(AuthService);
  protected readonly library = inject(LibraryService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  /** Menu mobile ouvert/fermé. */
  protected readonly menuOpen = signal(false);

  /** Liens principaux : générés avec @for pour éviter de répéter le HTML. */
  protected readonly links = [
    { path: '/', label: 'Accueil', exact: true },
    { path: '/films', label: 'Films', exact: false },
    { path: '/recommandations', label: 'Pour vous', exact: false },
  ];

  logout(): void {
    const name = this.auth.currentUser()?.username;
    this.auth.logout();
    this.menuOpen.set(false);
    this.toast.info(`À bientôt ${name} !`);
    this.router.navigate(['/']);
  }
}
