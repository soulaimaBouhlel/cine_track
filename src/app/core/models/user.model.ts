/** Utilisateur stocké dans json-server (collection "users"). */
export interface User {
  id: number;
  username: string;
  email: string;
  /**
   * ⚠️ Mot de passe en clair : acceptable UNIQUEMENT parce que json-server est un
   * faux backend pédagogique. Un vrai backend stockerait un hash (bcrypt) et
   * renverrait un jeton (JWT).
   */
  password: string;
  bio: string;
  avatarColor: string;
  createdAt: string;
}

/** Version "publique" de l'utilisateur, sans le mot de passe (gardée en mémoire). */
export type SessionUser = Omit<User, 'password'>;

/** Données envoyées par le formulaire d'inscription. */
export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  bio: string;
}
