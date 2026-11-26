import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  it('connecte l\'utilisateur et retire le mot de passe de la session', () => {
    auth.login('Demo@CineTrack.tn', 'Demo1234').subscribe();
    const req = http.expectOne((r) => r.url.endsWith('/users'));
    expect(req.request.params.get('email')).toBe('demo@cinetrack.tn'); // normalisé
    req.flush([{ id: 1, username: 'demo', email: 'demo@cinetrack.tn', password: 'Demo1234', bio: '', avatarColor: '#fff', createdAt: '' }]);

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.currentUser()?.username).toBe('demo');
    expect(JSON.stringify(auth.currentUser())).not.toContain('Demo1234');
    expect(localStorage.getItem('cinetrack.session')).toContain('demo');
  });

  it('renvoie une erreur si les identifiants sont faux', () => {
    let message = '';
    auth.login('x@y.tn', 'nope').subscribe({ error: (e: Error) => (message = e.message) });
    http.expectOne((r) => r.url.endsWith('/users')).flush([]);
    expect(message).toContain('incorrect');
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('logout vide la session', () => {
    localStorage.setItem('cinetrack.session', '{"id":1}');
    auth.logout();
    expect(auth.currentUser()).toBeNull();
    expect(localStorage.getItem('cinetrack.session')).toBeNull();
  });
});
