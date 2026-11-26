import { Film } from '../models/film.model';
import { LibraryEntry } from '../models/entry.model';
import { Review } from '../models/review.model';
import {
  bayesianRating,
  computeRecommendations,
  cosineSimilarity,
  filmToVector,
  similarFilms,
} from './recommendation.service';

/** Petit catalogue de test : 2 films de SF de Nolan, 1 romance, 1 film d'animation. */
const film = (id: number, title: string, director: string, genres: string[], year: number): Film => ({
  id, title, director, genres, year, runtime: 120, synopsis: '', posterUrl: '',
});
const FILMS: Film[] = [
  film(1, 'Inception', 'Christopher Nolan', ['Science-fiction', 'Action'], 2010),
  film(2, 'Interstellar', 'Christopher Nolan', ['Science-fiction', 'Drame'], 2014),
  film(3, 'Titanic', 'James Cameron', ['Romance', 'Drame'], 1997),
  film(4, 'Toy Story', 'John Lasseter', ['Animation', 'Comédie'], 1995),
  film(5, 'Dune', 'Denis Villeneuve', ['Science-fiction', 'Aventure'], 2021),
];
const review = (userId: number, filmId: number, rating: number): Review => ({
  id: filmId * 10 + userId, userId, filmId, rating, text: '', spoiler: false, createdAt: '',
});

describe('Moteur de recommandation', () => {
  it('transforme un film en vecteur pondéré', () => {
    const v = filmToVector(FILMS[0]);
    expect(v.get('genre:Science-fiction')).toBe(1);
    expect(v.get('réal:Christopher Nolan')).toBe(1.5);
    expect(v.get('décennie:2010')).toBe(0.5);
  });

  it('calcule une similarité cosinus entre 0 et 1', () => {
    const a = filmToVector(FILMS[0]);
    expect(cosineSimilarity(a, a)).toBeCloseTo(1);
    expect(cosineSimilarity(a, filmToVector(FILMS[3]))).toBe(0); // rien en commun
    const nolanVsNolan = cosineSimilarity(a, filmToVector(FILMS[1]));
    const nolanVsCameron = cosineSimilarity(a, filmToVector(FILMS[2]));
    expect(nolanVsNolan).toBeGreaterThan(nolanVsCameron);
  });

  it('la moyenne bayésienne pénalise les films avec peu de votes', () => {
    expect(bayesianRating([5])).toBeLessThan(bayesianRating([5, 5, 5, 5, 5]));
    expect(bayesianRating([])).toBe(3);
  });

  it('recommande des films proches de ce que l\'utilisateur a aimé', () => {
    const reviews = [review(1, 1, 5)]; // adore Inception
    const result = computeRecommendations(FILMS, reviews, 1, []);
    expect(result.mode).toBe('personalized');
    expect(result.items[0].film.title).toBe('Interstellar'); // même réalisateur + genre
    expect(result.items[0].reasons).toContain('Christopher Nolan');
    expect(result.items.some((i) => i.film.id === 1)).toBe(false); // déjà vu => exclu
  });

  it('une mauvaise note éloigne les films similaires', () => {
    const reviews = [review(1, 3, 1), review(1, 5, 5)]; // déteste Titanic, adore Dune
    const result = computeRecommendations(FILMS, reviews, 1, []);
    expect(result.items.map((i) => i.film.title)).not.toContain('Toy Story');
    expect(result.items[0].reasons).toContain('Science-fiction');
  });

  it('exclut la watchlist et l\'utilise comme signal d\'intérêt', () => {
    const entries: LibraryEntry[] = [{ id: 1, userId: 1, filmId: 4, status: 'watchlist', addedAt: '' }];
    const result = computeRecommendations(FILMS, [], 1, entries);
    expect(result.mode).toBe('personalized');
    expect(result.items.some((i) => i.film.id === 4)).toBe(false);
  });

  it('démarrage à froid : propose les films populaires', () => {
    const others = [review(2, 3, 5), review(3, 3, 5), review(2, 4, 2)];
    const result = computeRecommendations(FILMS, others, 1, []);
    expect(result.mode).toBe('popular');
    expect(result.items[0].film.title).toBe('Titanic');
  });

  it('trouve les films similaires à un film donné', () => {
    expect(similarFilms(FILMS[0], FILMS, 2).map((f) => f.title)).toEqual(['Interstellar', 'Dune']);
  });
});
