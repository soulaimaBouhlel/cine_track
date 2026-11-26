import { Injectable, signal } from '@angular/core';

/** Les 3 types de notification, chacun avec sa couleur (voir ToastContainerComponent). */
export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
}

/**
 * Service de notifications ("toasts") PARTAGÉ par toute l'application.
 *
 * `providedIn: 'root'` => Angular crée UNE SEULE instance (singleton) pour toute
 * l'application. N'importe quel composant ou service qui l'injecte reçoit la même
 * instance : c'est ce qui permet de "partager" des données entre composants.
 *
 * Exemple : FilmDetailComponent appelle toast.success(...) et c'est
 * ToastContainerComponent (dans app.html) qui affiche le message.
 */
@Injectable({ providedIn: 'root' })
export class ToastService {
  /** Compteur interne pour donner un id unique à chaque toast. */
  private nextId = 1;

  /**
   * Un "signal" est une valeur réactive : quand on la modifie avec .set()/.update(),
   * Angular met automatiquement à jour tous les templates qui la lisent.
   * On la garde privée (en écriture) et on expose une version en lecture seule.
   */
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  success(message: string): void { this.show('success', message); }
  error(message: string): void { this.show('error', message); }
  info(message: string): void { this.show('info', message); }

  /** Ajoute un toast puis le retire automatiquement après `duration` ms. */
  show(type: ToastType, message: string, duration = 3500): void {
    const toast: Toast = { id: this.nextId++, type, message };
    // update() reçoit l'ancienne valeur et renvoie la nouvelle (on ne modifie
    // jamais le tableau en place : on en crée un nouveau, c'est l'immutabilité).
    this._toasts.update((list) => [...list, toast]);
    setTimeout(() => this.dismiss(toast.id), duration);
  }

  dismiss(id: number): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
