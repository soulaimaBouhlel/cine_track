import { pickPosterField, resolvePosterUrl } from './poster-url';

describe('resolvePosterUrl', () => {
  it('garde une URL complète', () => {
    expect(resolvePosterUrl('https://site.com/a.jpg')).toBe('https://site.com/a.jpg');
    expect(resolvePosterUrl('  http://site.com/a.jpg ')).toBe('http://site.com/a.jpg');
  });

  it('complète un chemin TMDB', () => {
    expect(resolvePosterUrl('/qJ2tW6WMUDux911r6m7haRef0WH.jpg')).toBe('https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg');
  });

  it('complète une URL sans protocole', () => {
    expect(resolvePosterUrl('//cdn.site.com/a.jpg')).toBe('https://cdn.site.com/a.jpg');
  });

  it('transforme un chemin local en chemin depuis la racine', () => {
    expect(resolvePosterUrl('posters/inception.jpg')).toBe('/posters/inception.jpg');
    expect(resolvePosterUrl('/posters/inception.jpg')).toBe('/posters/inception.jpg');
  });

  it('renvoie "" quand il n\'y a pas d\'affiche', () => {
    expect(resolvePosterUrl('')).toBe('');
    expect(resolvePosterUrl('N/A')).toBe('');
    expect(resolvePosterUrl(null)).toBe('');
  });
});

describe('pickPosterField', () => {
  it('accepte les différents noms de champ', () => {
    expect(pickPosterField({ posterUrl: 'a.jpg' })).toBe('a.jpg');
    expect(pickPosterField({ posterUrl: '', poster: 'b.jpg' })).toBe('b.jpg');
    expect(pickPosterField({ Poster: 'N/A', poster_path: '/c.jpg' })).toBe('/c.jpg');
    expect(pickPosterField({ title: 'x' })).toBe('');
  });
});
