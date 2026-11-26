import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RegisterPayload, SessionUser, User } from '../models/user.model';

/** Clé utilisée pour mémoriser la session dans le localStorage du navigateur. */
const STORAGE_KEY = 'cinetrack.session';

/** Palette de couleurs d'avatar tirées au hasard à l'inscription. */
const AVATAR_COLORS = ['#f97316', '#10b981', '#38bdf8', '#a78bfa', '#f43f5e', '#facc15'];

/**
 * Service d'AUTHENTIFICATION (partagé).
 *
 * json-server n'a pas de vrai système de connexion : on SIMULE le backend.
 *  - Inscription : POST /users
 *  - Connexion   : GET /users?email=...&password=... (si on trouve 1 utilisateur => OK)
 *  - La session est gardée dans un signal + le localStorage (pour survivre au F5).
 *
 * Composants qui l'utilisent : Navbar, Login, Register, Profile, FilmDetail,
 * FilmList, ReviewService, LibraryService, authGuard...
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  /** inject() = façon moderne d'injecter une dépendance (équivaut au constructeur). */
  private readonly http = inject(HttpClient);
  private readonly usersUrl = `${environment.apiUrl}/users`;

  /** Utilisateur connecté (ou null). Initialisé depuis le localStorage. */
  private readonly _currentUser = signal<SessionUser | null>(this.readSession());
  readonly currentUser = this._currentUser.asReadonly();

  /** computed() = valeur dérivée, recalculée automatiquement quand currentUser change. */
  readonly isLoggedIn = computed(() => this._currentUser() !== null);

  /**
   * Connexion. Renvoie un Observable : rien ne part tant qu'un composant
   * n'a pas fait .subscribe().
   */
  login(email: string, password: string): Observable<SessionUser> {
    const params = { email: email.trim().toLowerCase(), password };
    return this.http.get<User[]>(this.usersUrl, { params }).pipe(
      // map transforme la réponse : tableau d'utilisateurs -> un seul utilisateur
      map((users) => {
        if (users.length === 0) {
          // Une erreur lancée ici arrive dans le callback "error" du subscribe
          throw new Error('Email ou mot de passe incorrect.');
        }
        return this.toSessionUser(users[0]);
      }),
      // tap exécute un effet de bord sans modifier la donnée : on ouvre la session
      tap((user) => this.startSession(user)),
    );
  }

  /** Inscription : vérifie l'unicité de l'email puis crée l'utilisateur. */
  register(payload: RegisterPayload): Observable<SessionUser> {
    const email = payload.email.trim().toLowerCase();
    return this.isEmailTaken(email).pipe(
      // switchMap enchaîne une 2e requête HTTP qui dépend du résultat de la 1re
      switchMap((taken) => {
        if (taken) {
          return throwError(() => new Error('Cet email est déjà utilisé.'));
        }
        const newUser: Omit<User, 'id'> = {
          username: payload.username.trim(),
          email,
          password: payload.password,
          bio: payload.bio.trim(),
          avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
          createdAt: new Date().toISOString(),
        };
        // json-server attribue lui-même l'id (auto-incrément)
        return this.http.post<User>(this.usersUrl, newUser);
      }),
      map((user) => this.toSessionUser(user)),
      tap((user) => this.startSession(user)),
    );
  }

  logout(): void {
    this._currentUser.set(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  /** Utilisé par le validateur asynchrone du formulaire d'inscription. */
  isEmailTaken(email: string): Observable<boolean> {
    return this.http
      .get<User[]>(this.usersUrl, { params: { email: email.trim().toLowerCase() } })
      .pipe(map((users) => users.length > 0));
  }

  /** Idem pour le pseudo. */
  isUsernameTaken(username: string): Observable<boolean> {
    return this.http
      .get<User[]>(this.usersUrl, { params: { username: username.trim() } })
      .pipe(map((users) => users.length > 0));
  }

  /** Récupère un profil public (pour afficher l'auteur d'une review par ex.). */
  getUser(id: number): Observable<SessionUser> {
    return this.http.get<User>(`${this.usersUrl}/${id}`).pipe(map((u) => this.toSessionUser(u)));
  }

  // ---------- méthodes privées ----------

  private startSession(user: SessionUser): void {
    this._currentUser.set(user);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  }

  /** Retire le mot de passe : on ne le garde jamais côté client. */
  private toSessionUser(user: User): SessionUser {
    const { password: _password, ...safeUser } = user;
    return safeUser;
  }

  private readSession(): SessionUser | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SessionUser) : null;
    } catch {
      return null; // JSON corrompu => on considère l'utilisateur déconnecté
    }
  }
}
