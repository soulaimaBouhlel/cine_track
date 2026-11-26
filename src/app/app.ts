import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';

/**
 * Composant RACINE (le premier chargé, sélecteur <app-root> dans index.html).
 * Il contient la structure commune à toutes les pages :
 *   Navbar  +  <router-outlet> (la page de la route active)  +  Footer  +  Toasts
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, FooterComponent, ToastContainerComponent],
  templateUrl: './app.html',
})
export class App {}
