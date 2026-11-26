import { ChangeDetectorRef, Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  passwordMatchValidator,
  strongPasswordValidator,
  uniqueValueValidator,
} from '../../shared/validators/custom-validators';

/**
 * INSCRIPTION — formulaire RÉACTIF avec tous les types de validation :
 *
 *  | Type                    | Exemple ici                                     |
 *  |-------------------------|-------------------------------------------------|
 *  | Prédéfini synchrone     | required, email, minLength, maxLength, pattern, requiredTrue |
 *  | Personnalisé synchrone  | strongPasswordValidator (majuscule + chiffre)   |
 *  | Personnalisé de GROUPE  | passwordMatchValidator (2 champs identiques)    |
 *  | Personnalisé ASYNCHRONE | uniqueValueValidator (email/pseudo déjà pris ? -> requête HTTP) |
 */
@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './register.component.html',
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly submitting = signal(false);
  protected readonly serverError = signal('');
  protected readonly bioMax = 160;

  /**
   * Syntaxe : nomDuChamp: [valeurInitiale, validateursSynchrones, validateursAsynchrones]
   * `updateOn: 'blur'` : pour le pseudo et l'email, la validation (et donc la requête
   * HTTP) n'a lieu qu'en quittant le champ.
   */
  readonly form = this.fb.group(
    {
      username: this.fb.control('', {
        validators: [Validators.required, Validators.minLength(3), Validators.maxLength(20), Validators.pattern(/^[a-z0-9_]+$/)],
        asyncValidators: [uniqueValueValidator((v) => this.auth.isUsernameTaken(v), 'usernameTaken')],
        updateOn: 'blur',
      }),
      email: this.fb.control('', {
        validators: [Validators.required, Validators.email],
        asyncValidators: [uniqueValueValidator((v) => this.auth.isEmailTaken(v), 'emailTaken')],
        updateOn: 'blur',
      }),
      password: ['', [Validators.required, Validators.minLength(8), strongPasswordValidator()]],
      confirmPassword: ['', Validators.required],
      bio: ['', Validators.maxLength(this.bioMax)],
      acceptTerms: [false, Validators.requiredTrue],
    },
    // Validateur appliqué au GROUPE entier (compare password et confirmPassword)
    { validators: passwordMatchValidator('password', 'confirmPassword') },
  );

  get c() {
    return this.form.controls;
  }

  ngOnInit(): void {
    // Le résultat d'un validateur asynchrone arrive "plus tard" (après la requête HTTP) :
    // on demande à Angular de rafraîchir l'affichage quand le statut change.
    this.form.statusChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.cdr.markForCheck());
  }

  /** Force du mot de passe de 0 à 4 (barre colorée sous le champ). */
  protected passwordStrength(): number {
    const v = this.c.password.value;
    return [v.length >= 8, /[A-Z]/.test(v), /\d/.test(v), /[^A-Za-z0-9]/.test(v)].filter(Boolean).length;
  }

  /** Affiche une erreur seulement si le champ a été touché (pas dès l'ouverture). */
  protected showError(name: keyof typeof this.form.controls): boolean {
    const control = this.c[name];
    return control.invalid && control.touched && !control.pending;
  }

  protected onSubmit(): void {
    if (this.form.invalid || this.form.pending) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.serverError.set('');
    const { username, email, password, bio } = this.form.getRawValue();
    this.auth.register({ username, email, password, bio }).subscribe({
      next: (user) => {
        this.toast.success(`Bienvenue ${user.username} ! Ajoutez quelques films pour recevoir des recommandations.`);
        this.router.navigate(['/films']);
      },
      error: (err: Error) => {
        this.submitting.set(false);
        this.serverError.set(err.message || "Erreur lors de l'inscription.");
      },
    });
  }
}
