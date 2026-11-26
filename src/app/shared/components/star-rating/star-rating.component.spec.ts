import { TestBed } from '@angular/core/testing';
import { StarRatingComponent } from './star-rating.component';

/** Test d'un composant : on le crée, on clique, on vérifie l'@Output. */
describe('StarRatingComponent', () => {
  it('émet la note cliquée', () => {
    const fixture = TestBed.createComponent(StarRatingComponent);
    const emitted: number[] = [];
    fixture.componentInstance.ratingChange.subscribe((v) => emitted.push(v));
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    expect(buttons.length).toBe(5);
    buttons[3].click(); // 4e étoile
    expect(emitted).toEqual([4]);
  });

  it('n\'émet rien en lecture seule', () => {
    const fixture = TestBed.createComponent(StarRatingComponent);
    fixture.componentRef.setInput('readonly', true);
    fixture.componentRef.setInput('rating', 3);
    const emitted: number[] = [];
    fixture.componentInstance.ratingChange.subscribe((v) => emitted.push(v));
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
    expect(buttons.filter((b) => b.classList.contains('text-brand-500')).length).toBe(3);
    buttons[0].click();
    expect(emitted).toEqual([]);
  });
});
