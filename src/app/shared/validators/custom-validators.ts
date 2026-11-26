import { AbstractControl, AsyncValidatorFn, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Observable, catchError, map, of, switchMap, timer } from 'rxjs';

/*
 * VALIDATEURS PERSONNALISÉS pour les formulaires réactifs.
 *
 * Un validateur est une fonction qui reçoit un contrôle (AbstractControl) et renvoie :
 *   - null                 => la valeur est VALIDE
 *   - un objet { cle: ... } => la valeur est INVALIDE ; la clé sert à afficher le
 *                             bon message dans le template (control.hasError('cle')).
 */

/**
 * Mot de passe "fort" : au moins une majuscule et un chiffre.
 * (La longueur minimale est gérée par le validateur prédéfini Validators.minLength.)
 */
export function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value: string = control.value ?? '';
    if (!value) return null; // le cas "vide" est géré par Validators.required
    const missing = {
      uppercase: !/[A-Z]/.test(value),
      digit: !/\d/.test(value),
    };
    return missing.uppercase || missing.digit ? { strongPassword: missing } : null;
  };
}

/**
 * Validateur de GROUPE (multi-champs) : les deux mots de passe doivent être identiques.
 * Il est placé sur le FormGroup, pas sur un champ, car il compare 2 champs.
 */
export function passwordMatchValidator(passwordKey = 'password', confirmKey = 'confirmPassword'): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const password = group.get(passwordKey)?.value;
    const confirm = group.get(confirmKey)?.value;
    if (!password || !confirm) return null;
    return password === confirm ? null : { passwordMismatch: true };
  };
}

/** Pour un groupe de cases à cocher : au moins `min` cases cochées. */
export function minSelectedValidator(min = 1): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const values = Object.values(group.value ?? {}) as boolean[];
    const selected = values.filter(Boolean).length;
    return selected >= min ? null : { minSelected: { required: min, actual: selected } };
  };
}

/** Refuse une chaîne composée uniquement d'espaces ("   "). */
export function noWhitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = control.value;
    if (typeof value !== 'string' || value.length === 0) return null;
    return value.trim().length === 0 ? { whitespace: true } : null;
  };
}

/**
 * VALIDATEUR ASYNCHRONE : interroge le serveur (json-server) pour savoir si une
 * valeur est déjà prise (email ou pseudo).
 *  - timer(400) : on attend 400 ms après la dernière frappe (évite une requête
 *    par lettre tapée : c'est un "debounce").
 *  - switchMap  : si l'utilisateur retape, la requête précédente est annulée.
 *  - catchError : si le serveur est injoignable, on ne bloque pas le formulaire.
 *
 * @param isTaken fonction qui renvoie Observable<boolean> (fournie par AuthService)
 * @param errorKey nom de l'erreur, ex. 'emailTaken'
 */
export function uniqueValueValidator(
  isTaken: (value: string) => Observable<boolean>,
  errorKey: string,
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> => {
    const value: string = (control.value ?? '').trim();
    if (!value) return of(null);
    return timer(400).pipe(
      switchMap(() => isTaken(value)),
      map((taken) => (taken ? { [errorKey]: true } : null)),
      catchError(() => of(null)),
    );
  };
}
