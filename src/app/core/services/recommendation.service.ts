import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LibraryEntry } from '../models/entry.model';
import { Film } from '../models/film.model';
import { Recommendation, RecommendationResult } from '../models/recommendation.model';
import { Review } from '../models/review.model';
import { FilmService } from './film.service';

/* =============================================================================
 *  MOTEUR DE RECOMMANDATION "IA" — filtrage basé sur le contenu
 *  (content-based filtering, une technique classique de machine learning)
 *
 *  1. Chaque film devient un VECTEUR de caractéristiques :
 *       { "genre:Drame": 1, "réal:Christopher Nolan": 1.5, "décennie:2010": 0.5 }
 *  2. On construit le PROFIL de goûts de l'utilisateur = somme des vecteurs des
 *     films qu'il connaît, pondérés par ce qu'il en pense :
 *       note 5 => +2, note 4 => +1, note 3 => 0, note 2 => -1, note 1 => -2
 *       vu sans note => +0.5, dans la watchlist => +1 (il en a envie)
 *  3. Pour chaque film qu'il n'a pas encore vu, on calcule la SIMILARITÉ COSINUS
 *     entre son profil et le vecteur du film (1 = identique, 0 = rien en commun).
 *  4. On mélange avec un peu de popularité (note moyenne de la communauté)
 *     et on garde les meilleurs, avec une explication ("parce que vous aimez...").
 *
 *  Tout est fait dans des fonctions PURES exportées => testables unitairement
 *  (voir recommendation.service.spec.ts).
 * ========================================================================== */

/** Vecteur creux : seules les caractéristiques présentes sont stockées. */
export type FeatureVector = Map<string, number>;

/** Poids de chaque type de caractéristique (le réalisateur compte plus qu'un genre). */
export const FEATURE_WEIGHTS = { genre: 1, director: 1.5, decade: 0.5 };

/** Transforme un film en vecteur de caractéristiques. */
export function filmToVector(film: Film): FeatureVector {
  const v: FeatureVector = new Map();
  for (const g of film.genres) v.set(`genre:${g}`, FEATURE_WEIGHTS.genre);
  // "Denis Villeneuve" ou "Daniel Kwan et Daniel Scheinert" => un ou plusieurs réalisateurs
  for (const d of film.director.split(/,| et /).map((s) => s.trim()).filter(Boolean)) {
    v.set(`réal:${d}`, FEATURE_WEIGHTS.director);
  }
  v.set(`décennie:${Math.floor(film.year / 10) * 10}`, FEATURE_WEIGHTS.decade);
  return v;
}

/** Similarité cosinus = produit scalaire / (norme A × norme B). */
export function cosineSimilarity(a: FeatureVector, b: FeatureVector): number {
  let dot = 0;
  for (const [key, value] of a) dot += value * (b.get(key) ?? 0);
  const norm = (v: FeatureVector) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0));
  const denominator = norm(a) * norm(b);
  return denominator === 0 ? 0 : dot / denominator;
}

/** Convertit une note (1..5) en "intérêt" (-2..+2). */
export function ratingToWeight(rating: number): number {
  return rating - 3;
}

/** Construit le profil de goûts à partir des critiques et de la bibliothèque. */
export function buildTasteProfile(films: Film[], userReviews: Review[], entries: LibraryEntry[]): FeatureVector {
  const profile: FeatureVector = new Map();
  const filmById = new Map(films.map((f) => [f.id, f]));

  // Poids de chaque film connu. Une critique est plus précise qu'une entrée de bibliothèque.
  const weights = new Map<number, number>();
  for (const e of entries) weights.set(e.filmId, e.status === 'watchlist' ? 1 : 0.5);
  for (const r of userReviews) weights.set(r.filmId, ratingToWeight(r.rating));

  for (const [filmId, weight] of weights) {
    const film = filmById.get(filmId);
    if (!film || weight === 0) continue;
    for (const [feature, value] of filmToVector(film)) {
      profile.set(feature, (profile.get(feature) ?? 0) + weight * value);
    }
  }
  return profile;
}

/**
 * Moyenne bayésienne : évite qu'un film noté 5/5 par une seule personne passe
 * devant un film noté 4,6/5 par 50 personnes. On "tire" la moyenne vers 3 tant
 * qu'il y a peu de votes (m = 2 votes fictifs à 3/5).
 */
export function bayesianRating(ratings: number[], prior = 3, m = 2): number {
  const sum = ratings.reduce((s, r) => s + r, 0);
  return (sum + prior * m) / (ratings.length + m);
}

/** Libellé lisible d'une caractéristique : "genre:Drame" => "Drame". */
export function featureLabel(feature: string): string {
  const [type, value] = feature.split(':');
  return type === 'décennie' ? `Années ${value}` : value;
}

/** Le cœur de l'algorithme : renvoie le résultat complet affiché par la page. */
export function computeRecommendations(
  films: Film[],
  allReviews: Review[],
  userId: number,
  entries: LibraryEntry[],
  limit = 8,
): RecommendationResult {
  const userReviews = allReviews.filter((r) => r.userId === userId);
  const profile = buildTasteProfile(films, userReviews, entries);

  // Films déjà connus (vus, notés ou en watchlist) => on ne les recommande pas
  const known = new Set([...entries.map((e) => e.filmId), ...userReviews.map((r) => r.filmId)]);
  const candidates = films.filter((f) => !known.has(f.id));

  const popularity = (film: Film) =>
    bayesianRating(allReviews.filter((r) => r.filmId === film.id).map((r) => r.rating)) / 5;

  const topTastes = [...profile.entries()]
    .filter(([, w]) => w > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([feature, weight]) => ({ label: featureLabel(feature), weight: Math.round(weight * 10) / 10 }));

  // Démarrage à froid : aucun goût positif connu => on propose les films populaires
  if (topTastes.length === 0) {
    const items = candidates
      .map((film) => ({ film, score: popularity(film), reasons: ['Populaire sur CinéTrack'] }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    return { mode: 'popular', items, topTastes };
  }

  const items: Recommendation[] = candidates
    .map((film) => {
      const vector = filmToVector(film);
      const similarity = Math.max(0, cosineSimilarity(profile, vector)); // négatif => 0
      const score = 0.85 * similarity + 0.15 * popularity(film);
      // Explication : les caractéristiques du film qui "pèsent" le plus dans le profil
      const reasons = [...vector.entries()]
        .map(([feature, value]) => ({ feature, contribution: value * (profile.get(feature) ?? 0) }))
        .filter((x) => x.contribution > 0)
        .sort((a, b) => b.contribution - a.contribution)
        .slice(0, 2)
        .map((x) => featureLabel(x.feature));
      return { film, score: Math.round(score * 100) / 100, reasons };
    })
    .filter((rec) => rec.reasons.length > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return { mode: 'personalized', items, topTastes };
}

/** Films les plus proches d'un film donné (section "Films similaires"). */
export function similarFilms(target: Film, films: Film[], limit = 4): Film[] {
  const targetVector = filmToVector(target);
  return films
    .filter((f) => f.id !== target.id)
    .map((film) => ({ film, sim: cosineSimilarity(targetVector, filmToVector(film)) }))
    .filter((x) => x.sim > 0)
    .sort((a, b) => b.sim - a.sim)
    .slice(0, limit)
    .map((x) => x.film);
}

/**
 * Le service Angular ne fait que récupérer les données (HTTP) puis appelle
 * les fonctions pures ci-dessus. Séparer "récupération" et "calcul" rend le code
 * plus clair et testable.
 */
@Injectable({ providedIn: 'root' })
export class RecommendationService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  recommendFor(userId: number, limit = 8): Observable<RecommendationResult> {
    return forkJoin({
      films: this.http.get<Film[]>(`${this.api}/films`).pipe(map((list) => list.map(FilmService.normalize))),
      reviews: this.http.get<Review[]>(`${this.api}/reviews`),
      entries: this.http.get<LibraryEntry[]>(`${this.api}/entries`, { params: { userId } }),
    }).pipe(map(({ films, reviews, entries }) => computeRecommendations(films, reviews, userId, entries, limit)));
  }

  /** Film le mieux noté (>= 4) par un utilisateur, utilisé pour interroger TMDB. */
  topRatedFilmOf(userId: number, films: Film[]): Observable<Film | undefined> {
    return this.http
      .get<Review[]>(`${this.api}/reviews`, { params: { userId, _sort: 'rating', _order: 'desc' } })
      .pipe(
        map((reviews) =>
          reviews
            .filter((r) => r.rating >= 4)
            .map((r) => films.find((f) => f.id === r.filmId))
            .find((f) => !!f?.tmdbId),
        ),
      );
  }

  similarTo(film: Film, limit = 4): Observable<Film[]> {
    return this.http
      .get<Film[]>(`${this.api}/films`)
      .pipe(map((films) => similarFilms(film, films.map(FilmService.normalize), limit)));
  }
}
