import { Component, inject, signal } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * CONNEXION — formulaire "TEMPLATE-DRIVEN" (piloté par le template).
 *
 * Contrairement au formulaire réactif de l'inscription, ici tout est déclaré
 * dans le HTML : [(ngModel)], name, required, email, minlength...
 * Angular crée automatiquement le FormGroup en coulisses ; on y accède avec
 * une variable de référence de template : #loginForm="ngForm".
 *
 * On montre ainsi LES DEUX approches vues en cours.
 */
@Component({
  selector: 'app-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Modèle lié aux champs par [(ngModel)]. */
  protected credentials = { email: '', password: '' };
  protected showPassword = false;
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');

  /** Comptes de démonstration (présents dans server/db.json). */
  protected readonly demoAccounts = [
    { email: 'demo@cinetrack.tn', password: 'Demo1234', label: 'demo (SF)' },
    { email: 'yasmine@cinetrack.tn', password: 'Yasmine123', label: 'yasmine (animation)' },
    { email: 'karim@cinetrack.tn', password: 'Karim1234', label: 'karim (thriller)' },
  ];

  protected fillDemo(account: { email: string; password: string }): void {
    this.credentials = { email: account.email, password: account.password };
  }

  /** Le formulaire est passé en paramètre depuis le template : (ngSubmit)="onSubmit(loginForm)". */
  protected onSubmit(form: NgForm): void {
    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    this.errorMessage.set('');
    this.auth.login(this.credentials.email, this.credentials.password).subscribe({
      next: (user) => {
        this.toast.success(`Bon retour parmi nous, ${user.username} !`);
        // Retour à la page demandée avant la redirection du guard (ou au profil)
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') ?? '/profil';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err: Error) => {
        this.loading.set(false);
        this.errorMessage.set(err.message || 'Connexion impossible.');
      },
    });
  }
}
