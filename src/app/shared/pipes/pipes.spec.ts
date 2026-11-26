import { DurationPipe } from './duration.pipe';
import { TruncatePipe } from './truncate.pipe';
import { TimeAgoPipe } from './time-ago.pipe';

/*
 * Tests unitaires des PIPES personnalisés (Vitest : describe / it / expect).
 * Un pipe est une simple classe : on l'instancie et on appelle transform().
 */
describe('DurationPipe', () => {
  const pipe = new DurationPipe();

  it('convertit les minutes en heures et minutes', () => {
    expect(pipe.transform(148)).toBe('2 h 28 min');
    expect(pipe.transform(120)).toBe('2 h');
    expect(pipe.transform(45)).toBe('45 min');
  });

  it('propose un format court', () => {
    expect(pipe.transform(148, 'short')).toBe('2h28');
    expect(pipe.transform(125, 'short')).toBe('2h05');
  });

  it('gère les valeurs absentes', () => {
    expect(pipe.transform(null)).toBe('—');
    expect(pipe.transform(0)).toBe('—');
  });
});

describe('TruncatePipe', () => {
  const pipe = new TruncatePipe();

  it('ne touche pas un texte court', () => {
    expect(pipe.transform('Court', 20)).toBe('Court');
  });

  it('coupe au dernier espace et ajoute "…"', () => {
    expect(pipe.transform('Un voleur spécialisé dans les rêves', 20)).toBe('Un voleur spécialisé…');
  });

  it('renvoie une chaîne vide pour null', () => {
    expect(pipe.transform(null)).toBe('');
  });
});

describe('TimeAgoPipe', () => {
  const pipe = new TimeAgoPipe();
  const now = new Date('2026-11-26T12:00:00Z');

  it('affiche "à l\'instant" pour moins d\'une minute', () => {
    expect(pipe.transform('2026-11-26T11:59:30Z', now)).toBe("à l'instant");
  });

  it('gère le singulier et le pluriel', () => {
    expect(pipe.transform('2026-11-26T11:00:00Z', now)).toBe('il y a 1 heure');
    expect(pipe.transform('2026-11-23T12:00:00Z', now)).toBe('il y a 3 jours');
    expect(pipe.transform('2026-11-05T12:00:00Z', now)).toBe('il y a 3 semaines');
    expect(pipe.transform('2024-11-01T12:00:00Z', now)).toBe('il y a 2 ans');
  });
});
