import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Film } from '../models/film.model';
import { PosterService, extractWikiImages, wikiCandidates } from './poster.service';

const film = (id: number, extra: Partial<Film> = {}): Film => ({
  id, title: 'Barbie', originalTitle: 'Barbie', year: 2023, director: 'x', genres: [], runtime: 1, synopsis: '', posterUrl: '', ...extra,
});

describe('PosterService', () => {
  it('propose plusieurs titres Wikipédia si wikiTitle est absent', () => {
    expect(wikiCandidates(film(1))).toEqual(['Barbie (2023 film)', 'Barbie (film)', 'Barbie']);
    expect(wikiCandidates(film(1, { wikiTitle: 'Barbie (film)' }))).toEqual(['Barbie (film)']);
  });

  it('suit les normalisations et redirections de Wikipédia', () => {
    const images = extractWikiImages(
      {
        query: {
          normalized: [{ from: 'seven (film)', to: 'Seven (film)' }],
          redirects: [{ from: 'Seven (film)', to: 'Seven (1995 film)' }],
          pages: [{ title: 'Seven (1995 film)', thumbnail: { source: 'https://upload.wikimedia.org/seven.jpg' } }, { title: 'Nope', missing: true }],
        },
      },
      ['seven (film)', 'Nope'],
    );
    expect(images.get('seven (film)')).toBe('https://upload.wikimedia.org/seven.jpg');
    expect(images.has('Nope')).toBe(false);
  });

  it('regroupe les films en une requête puis enregistre l\'affiche dans json-server', async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const service = TestBed.inject(PosterService);
    const http = TestBed.inject(HttpTestingController);

    const results: string[] = [];
    service.find(film(1, { wikiTitle: 'Inception' })).subscribe((u) => results.push(u));
    service.find(film(2, { wikiTitle: 'Up (2009 film)' })).subscribe((u) => results.push(u));
    await new Promise((r) => setTimeout(r, 80)); // laisse passer le regroupement de 50 ms

    const req = http.expectOne((r) => r.url.includes('wikipedia.org'));
    expect(req.request.params.get('titles')).toBe('Inception|Up (2009 film)');
    expect(req.request.params.get('pilicense')).toBe('any');
    req.flush({ query: { pages: [{ title: 'Inception', thumbnail: { source: 'https://img/inception.jpg' } }, { title: 'Up (2009 film)' }] } });

    expect(results).toEqual(['https://img/inception.jpg', '']);
    const patch = http.expectOne('http://localhost:3000/films/1');
    expect(patch.request.method).toBe('PATCH');
    expect(patch.request.body).toEqual({ posterUrl: 'https://img/inception.jpg' });
    http.verify();
  });
});
