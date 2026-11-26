import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { FilmService } from './film.service';
import { Film } from '../models/film.model';
import { Review } from '../models/review.model';

/**
 * Test d'un service HTTP : HttpTestingController remplace le vrai serveur.
 * On vérifie l'URL appelée et on renvoie une fausse réponse.
 */
describe('FilmService', () => {
  let service: FilmService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(FilmService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify()); // aucune requête inattendue

  it('envoie les paramètres de recherche json-server', () => {
    service.getAll({ search: 'nolan', genre: 'Drame', sort: 'year-desc' }).subscribe();
    const req = http.expectOne((r) => r.url === 'http://localhost:3000/films');
    expect(req.request.params.get('q')).toBe('nolan');
    expect(req.request.params.get('genres_like')).toBe('Drame');
    expect(req.request.params.get('_sort')).toBe('year');
    expect(req.request.params.get('_order')).toBe('desc');
    req.flush([]);
  });

  it('calcule la note moyenne de chaque film', () => {
    const films = [{ id: 1 }, { id: 2 }] as Film[];
    const reviews = [{ filmId: 1, rating: 5 }, { filmId: 1, rating: 4 }] as Review[];
    const result = FilmService.attachStats(films, reviews);
    expect(result[0]).toMatchObject({ averageRating: 4.5, reviewCount: 2 });
    expect(result[1]).toMatchObject({ averageRating: null, reviewCount: 0 });
  });
});
