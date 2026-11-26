import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RatingColorDirective } from './rating-color.directive';

/** Pour tester une directive, on la pose sur un petit composant "hôte" de test. */
@Component({
  imports: [RatingColorDirective],
  template: `<span id="good" [appRatingColor]="5">5</span><span id="bad" [appRatingColor]="1">1</span>`,
})
class HostComponent {}

describe('RatingColorDirective', () => {
  it('colore en vert une bonne note et en rouge une mauvaise', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector<HTMLElement>('#good')!.style.color).toBe('rgb(52, 211, 153)');
    expect(el.querySelector<HTMLElement>('#bad')!.style.color).toBe('rgb(248, 113, 113)');
  });
});
