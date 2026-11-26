import { Directive, ElementRef, HostListener, Input, OnChanges, OnDestroy, inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { Film } from '../../core/models/film.model';
import { PosterService } from '../../core/services/poster.service';
import { resolvePosterUrl } from '../../core/utils/poster-url';

/** Une couleur par genre : les affiches générées sont reconnaissables d'un coup d'œil. */
const GENRE_COLORS: Record<string, [string, string]> = {
  Action: ['#7f1d1d', '#ef4444'],
  Animation: ['#065f46', '#34d399'],
  Aventure: ['#78350f', '#f59e0b'],
  Comédie: ['#854d0e', '#facc15'],
  Crime: ['#1f2937', '#9ca3af'],
  Drame: ['#1e3a8a', '#60a5fa'],
  Fantastique: ['#581c87', '#c084fc'],
  Histoire: ['#44403c', '#d6d3d1'],
  Horreur: ['#450a0a', '#991b1b'],
  Musical: ['#831843', '#f472b6'],
  Mystère: ['#312e81', '#818cf8'],
  Romance: ['#9f1239', '#fb7185'],
  'Science-fiction': ['#0c4a6e', '#22d3ee'],
  Thriller: ['#3f3f46', '#f97316'],
};

/**
 * DIRECTIVE D'ATTRIBUT PERSONNALISÉE.
 * Usage : <img [appPosterFallback]="film.posterUrl" [posterTitle]="film.title"
 *               [posterGenre]="film.genres[0]" [posterLookup]="film">
 *
 * 1. L'adresse reçue est normalisée par resolvePosterUrl() : URL complète, chemin
 *    TMDB ("/abc.jpg"), fichier local ("posters/x.jpg")...
 * 2. referrerpolicy="no-referrer" : le navigateur n'envoie pas l'en-tête Referer.
 *    Beaucoup de sites (protection "anti-hotlink") refusent leurs images quand ce
 *    Referer indique un autre site (ici localhost:4200).
 * 3. Si l'URL est vide et que [posterLookup] est fourni, PosterService cherche la
 *    vraie affiche (TMDB ou Wikipédia). En attendant, une affiche est générée.
 * 4. Si l'URL est vide OU si l'image ne charge pas (événement "error"), la directive
 *    remplace l'image par une affiche SVG générée (dégradé selon le genre + titre)
 *    et affiche l'URL fautive dans la console du navigateur (F12) pour déboguer.
 * Une directive d'attribut modifie le comportement/l'apparence d'un élément existant,
 * contrairement à un composant qui a son propre template.
 */
@Directive({ selector: 'img[appPosterFallback]' })
export class PosterFallbackDirective implements OnChanges, OnDestroy {
  private readonly posters = inject(PosterService);
  private lookup?: Subscription;

  /** ElementRef = référence vers l'élément <img> du DOM sur lequel la directive est posée. */
  private readonly img = inject<ElementRef<HTMLImageElement>>(ElementRef);

  @Input('appPosterFallback') src: string | null | undefined = '';
  @Input() posterTitle = '';
  @Input() posterGenre = '';
  /** Film à utiliser pour chercher automatiquement l'affiche si l'URL est vide. */
  @Input() posterLookup: Film | null = null;
  /** Évite de chercher deux fois la même affiche après une erreur. */
  private lookedUp = false;

  /** Évite une boucle infinie si l'affiche générée échouait aussi. */
  private usingFallback = false;

  /** Appelé à chaque changement d'un @Input. */
  ngOnChanges(): void {
    const img = this.img.nativeElement;
    this.usingFallback = false;
    img.alt = `Affiche : ${this.posterTitle}`;
    img.referrerPolicy = 'no-referrer'; // AVANT de définir src
    this.lookup?.unsubscribe();
    this.lookedUp = false;
    const url = resolvePosterUrl(this.src);
    if (url) {
      img.src = url;
    } else {
      this.applyFallback();
      this.searchPoster();
    }
  }

  ngOnDestroy(): void {
    this.lookup?.unsubscribe(); // évite une fuite mémoire si la carte disparaît
  }

  /** Demande la vraie affiche à PosterService et l'affiche dès qu'elle arrive. */
  private searchPoster(): void {
    if (!this.posterLookup || this.lookedUp) return;
    this.lookedUp = true;
    this.lookup = this.posters.find(this.posterLookup).subscribe((found) => {
      if (!found) return;
      this.usingFallback = false;
      this.img.nativeElement.src = resolvePosterUrl(found);
    });
  }

  /** @HostListener écoute un événement de l'élément hôte (ici l'échec de chargement). */
  @HostListener('error')
  onError(): void {
    if (this.usingFallback) return;
    console.warn(
      `[CinéTrack] Affiche introuvable pour « ${this.posterTitle} » : ${this.img.nativeElement.src}\n` +
        "Vérifiez que l'URL ouvre bien une IMAGE (.jpg/.png/.webp) dans un nouvel onglet.",
    );
    this.applyFallback();
    this.searchPoster(); // l'URL enregistrée est cassée : on tente de retrouver l'affiche
  }

  private applyFallback(): void {
    this.usingFallback = true;
    this.img.nativeElement.src = buildPosterSvg(this.posterTitle, this.posterGenre);
  }
}

/** Fabrique une image SVG (encodée en data URI) avec le titre découpé en lignes. */
export function buildPosterSvg(title: string, genre: string): string {
  const [dark, light] = GENRE_COLORS[genre] ?? ['#1f2937', '#f97316'];
  const words = title.split(' ');
  const lines: string[] = [];
  for (const word of words) {
    const last = lines[lines.length - 1];
    if (last && (last + ' ' + word).length <= 14) lines[lines.length - 1] = last + ' ' + word;
    else lines.push(word);
  }
  const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const text = lines
    .slice(0, 5)
    .map((l, i) => `<text x="24" y="${330 - (lines.slice(0, 5).length - 1 - i) * 34}" font-size="28" font-weight="700" fill="#fff" font-family="Georgia, serif">${escape(l)}</text>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="450" viewBox="0 0 300 450">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>
    <rect width="300" height="450" fill="url(#g)"/>
    <circle cx="230" cy="90" r="120" fill="#fff" fill-opacity="0.08"/>
    <text x="24" y="48" font-size="13" letter-spacing="3" fill="#fff" fill-opacity="0.8" font-family="Arial, sans-serif">${escape(genre.toUpperCase())}</text>
    ${text}
    <rect x="24" y="370" width="40" height="4" fill="#fff"/>
  </svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
