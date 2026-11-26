import { FormControl, FormGroup } from '@angular/forms';
import { firstValueFrom, of } from 'rxjs';
import {
  minSelectedValidator,
  noWhitespaceValidator,
  passwordMatchValidator,
  strongPasswordValidator,
  uniqueValueValidator,
} from './custom-validators';

describe('Validateurs personnalisés', () => {
  it('strongPassword exige une majuscule et un chiffre', () => {
    const validator = strongPasswordValidator();
    expect(validator(new FormControl('Secret123'))).toBeNull();
    expect(validator(new FormControl('secret123'))).toEqual({ strongPassword: { uppercase: true, digit: false } });
    expect(validator(new FormControl('Secretttt'))).toEqual({ strongPassword: { uppercase: false, digit: true } });
    expect(validator(new FormControl(''))).toBeNull(); // le vide est géré par required
  });

  it('passwordMatch compare deux champs du groupe', () => {
    const group = new FormGroup(
      { password: new FormControl('Secret123'), confirmPassword: new FormControl('Autre123') },
      { validators: passwordMatchValidator() },
    );
    expect(group.hasError('passwordMismatch')).toBe(true);
    group.controls.confirmPassword.setValue('Secret123');
    expect(group.hasError('passwordMismatch')).toBe(false);
  });

  it('minSelected compte les cases cochées', () => {
    const group = new FormGroup(
      { Action: new FormControl(false), Drame: new FormControl(false) },
      { validators: minSelectedValidator(1) },
    );
    expect(group.hasError('minSelected')).toBe(true);
    group.controls.Drame.setValue(true);
    expect(group.valid).toBe(true);
  });

  it('noWhitespace refuse une chaîne d\'espaces', () => {
    expect(noWhitespaceValidator()(new FormControl('   '))).toEqual({ whitespace: true });
    expect(noWhitespaceValidator()(new FormControl(' ok '))).toBeNull();
  });

  it('uniqueValue (asynchrone) signale une valeur déjà prise', async () => {
    const takenValidator = uniqueValueValidator(() => of(true), 'emailTaken');
    const freeValidator = uniqueValueValidator(() => of(false), 'emailTaken');
    const control = new FormControl('demo@cinetrack.tn');
    // firstValueFrom transforme l'Observable en Promise pour pouvoir utiliser await
    expect(await firstValueFrom(takenValidator(control) as never)).toEqual({ emailTaken: true });
    expect(await firstValueFrom(freeValidator(control) as never)).toBeNull();
  });
});
