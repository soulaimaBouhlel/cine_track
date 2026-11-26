import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { EMPTY, Observable, ReplaySubject, Subject, catchError, concatMap, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Film } from '../models/film.model';
import { FilmService } from './film.service';
import { TmdbService } from './tmdb.service';

/* =============================================================================
 *  RECHERCHE AUTOMATIQUE DES AFFICHES
 *
 *  Quand un film n'a pas d'affiche (posterUrl vide), la directive
 *  appPosterFallback demande à ce service de la trouver :
 *    1. avec TMDB si une clé est configurée et que le film a un tmdbId ;
 *    2. sinon avec l'API de Wikipédia (gratuite, sans clé) : l'image principale
 *       d'un article de film est son affiche.
 *  L'URL trouvée est ENREGISTRÉE dans json-server (PATCH /films/:id) : la
 *  recherche n'a lieu qu'une seule fois par film.
 *
 *  Optimisation : les demandes arrivant en même temps (ex. les 42 cartes du
 *  catalogue) sont REGROUPÉES en quelques requêtes Wikipédia (15 films chacune).
 * ========================================================================== */

/** Réponse (simplifiée) de l'API Wikipédia avec formatversion=2. */
export interface WikiResponse {
  query?: {
    normalized?: { from: string; to: string }[];
    redirects?: { from: string; to: string }[];
    pages?: { title: string; missing?: boolean; thumbnail?: { source: string } }[];
  };
}

/**
 * Titres Wikipédia à essayer, du plus précis au plus général.
 * Ex. pour un film ajouté à la main : "Barbie (2023 film)", "Barbie (film)", "Barbie".
 */
export function wikiCandidates(film: Film): string[] {
  if (film.wikiTitle) return [film.wikiTitle];
  const name = (film.originalTitle || film.title).trim();
  return [`${name} (${film.year} film)`, `${name} (film)`, name];
}

/**
 * Lit la réponse de Wikipédia et renvoie : titre DEMANDÉ -> URL de l'image.
 * Wikipédia peut renommer le titre (normalisation, redirection) : on suit ces
 * renommages pour retrouver la page correspondant à chaque titre demandé.
 */
export function extractWikiImages(response: WikiResponse, requested: string[]): Map<string, string> {
  const q = response.query ?? {};
  const rename = new Map<string, string>();
  for (const n of [...(q.normalized ?? []), ...(q.redirects ?? [])]) rename.set(n.from, n.to);
  const imageByTitle = new Map((q.pages ?? []).filter((p) => p.thumbnail).map((p) => [p.title, p.thumbnail!.source]));

  const result = new Map<string, string>();
  for (const title of requested) {
    let final = title;
    for (let i = 0; i < 3 && rename.has(final); i++) final = rename.get(final)!; // normalisé puis redirigé
    const image = imageByTitle.get(final);
    if (image) result.set(title, image);
  }
  return result;
}

interface PendingFilm {
  film: Film;
  result: ReplaySubject<string>;
}

@Injectable({ providedIn: 'root' })
export class PosterService {
  private readonly http = inject(HttpClient);
  private readonly tmdb = inject(TmdbService);
  private readonly filmService = inject(FilmService);

  /** Un résultat par film (même si 3 composants demandent le même film). */
  private readonly cache = new Map<number, Observable<string>>();
  private queue: PendingFilm[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * File d'enregistrement : json-server (en mode --watch) perd des écritures si
   * plusieurs PATCH arrivent en même temps. concatMap les envoie UN PAR UN
   * (le suivant part quand le précédent est terminé).
   */
  private readonly saves$ = new Subject<{ id: number; posterUrl: string }>();

  constructor() {
    this.saves$
      .pipe(concatMap(({ id, posterUrl }) => this.filmService.update(id, { posterUrl }).pipe(catchError(() => EMPTY))))
      .subscribe();
  }

  /** Renvoie l'URL de l'affiche trouvée, ou '' si aucune. */
  find(film: Film): Observable<string> {
    if (!environment.autoFetchPosters || film.id <= 0) return of('');
    const cached = this.cache.get(film.id);
    if (cached) return cached;

    // ReplaySubject(1) : garde le dernier résultat pour les abonnés qui arrivent après
    const result = new ReplaySubject<string>(1);
    this.cache.set(film.id, result);

    if (this.tmdb.isEnabled && film.tmdbId) {
      this.tmdb
        .getAsFilm(film.tmdbId)
        .pipe(map((f) => f.posterUrl), catchError(() => of('')))
        .subscribe((url) => this.resolve({ film, result }, url));
    } else {
      // On attend 50 ms que les autres cartes de la page s'inscrivent, puis on envoie un lot
      this.queue.push({ film, result });
      this.flushTimer ??= setTimeout(() => this.flush(), 50);
    }
    return result;
  }

  private flush(): void {
    const pending = this.queue;
    this.queue = [];
    this.flushTimer = null;
    for (let i = 0; i < pending.length; i += 15) this.askWikipedia(pending.slice(i, i + 15));
  }

  private askWikipedia(batch: PendingFilm[]): void {
    const titles = [...new Set(batch.flatMap((p) => wikiCandidates(p.film)))];
    const params = {
      action: 'query',
      format: 'json',
      formatversion: '2',
      origin: '*', // autorise l'appel depuis le navigateur (CORS)
      redirects: '1', // suit les redirections ("Seven (film)" -> "Seven (1995 film)")
      prop: 'pageimages', // image principale de la page = l'affiche
      piprop: 'thumbnail',
      pithumbsize: '500', // largeur en pixels
      pilicense: 'any', // les affiches ne sont pas libres de droits : sans ce paramètre elles sont exclues
      titles: titles.join('|'), // plusieurs pages en UNE requête
    };
    this.http
      .get<WikiResponse>(environment.wikipediaApiUrl, { params })
      .pipe(catchError(() => of({} as WikiResponse)))
      .subscribe((response) => {
        const images = extractWikiImages(response, titles);
        for (const pending of batch) {
          // premier titre candidat qui a une image
          const url = wikiCandidates(pending.film).map((t) => images.get(t)).find(Boolean) ?? '';
          this.resolve(pending, url);
        }
      });
  }

  /** Transmet le résultat et l'enregistre dans json-server pour les prochaines visites. */
  private resolve({ film, result }: PendingFilm, url: string): void {
    result.next(url);
    result.complete();
    if (url) this.saves$.next({ id: film.id, posterUrl: url });
  }
}
