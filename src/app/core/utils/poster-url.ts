import { environment } from '../../../environments/environment';

/**
 * Transforme n'importe quelle "adresse d'affiche" renvoyée par une API en URL
 * que la balise <img> peut charger.
 *
 *  | Ce que l'API envoie                     | URL utilisée                                     |
 *  |-----------------------------------------|--------------------------------------------------|
 *  | "https://site.com/affiche.jpg"          | inchangée                                        |
 *  | "//site.com/affiche.jpg"                | "https://site.com/affiche.jpg"                   |
 *  | "/qJ2tW6WMUDux911r6m7haRef0WH.jpg"      | TMDB : "https://image.tmdb.org/t/p/w500/qJ2...jpg" |
 *  | "posters/inception.jpg" ou "/posters/…" | fichier local du dossier public/ d'Angular       |
 *  | "data:image/png;base64,…"               | inchangée (image intégrée)                       |
 *  | "", "N/A" (OMDb), null                  | "" => la directive dessine une affiche           |
 */
export function resolvePosterUrl(raw: string | null | undefined): string {
  const value = (raw ?? '').trim();
  if (!value || value.toUpperCase() === 'N/A') return '';

  if (/^(https?:|data:image\/|blob:)/i.test(value)) return value;
  if (value.startsWith('//')) return 'https:' + value;

  // Chemin TMDB : un seul segment qui commence par "/" (ex. "/abc123.jpg")
  if (/^\/[^/]+\.(jpe?g|png|webp)$/i.test(value)) return environment.tmdbImageUrl + value;

  // Sinon : fichier local servi par Angular (dossier public/), chemin depuis la racine
  return '/' + value.replace(/^\/+/, '');
}

/**
 * Les API n'utilisent pas toutes le même nom de champ pour l'affiche :
 * posterUrl (notre modèle), poster, Poster (OMDb), poster_path (TMDB), image...
 * On prend le premier champ non vide trouvé.
 */
export const POSTER_FIELDS = ['posterUrl', 'poster', 'Poster', 'poster_path', 'posterPath', 'image', 'imageUrl', 'img', 'cover'];

export function pickPosterField(source: Record<string, unknown>): string {
  for (const field of POSTER_FIELDS) {
    const value = source[field];
    if (typeof value === 'string' && value.trim() && value.trim().toUpperCase() !== 'N/A') return value.trim();
  }
  return '';
}
