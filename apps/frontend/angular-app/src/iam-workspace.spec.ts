import { expectAccessible } from './accessibility';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, expect, test, vi } from 'vitest';
import { ProjectsApi } from '@workspace/frontend-data-access/graphql/api';
import { RestApi } from '@workspace/frontend-data-access/rest/api';
import { authInterceptor } from '@workspace/frontend-data-access/rest/auth-interceptor';
import { Workspace } from '@workspace/frontend-features/workspace';

afterEach(() => {
  localStorage.removeItem('workspace.language');
  document.documentElement.lang = 'fr';
});

function workspace() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      { provide: ProjectsApi, useValue: { list: () => of({ data: { projects: [] } }) } },
    ],
  });
  const fixture = TestBed.createComponent(Workspace);
  const root: HTMLElement = fixture.nativeElement;
  fixture.detectChanges();

  return {
    root,
    http: TestBed.inject(HttpTestingController),
    api: TestBed.inject(RestApi),
    async openMenu(selector: string) {
      root.querySelector<HTMLButtonElement>(selector)!.click();
      fixture.detectChanges();
      await fixture.whenStable();
      return document.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]');
    },
    openLogin() {
      const button = root.querySelector<HTMLButtonElement>('header button[aria-label="Se connecter"]');
      expect(button).not.toBeNull();
      button!.click();
      fixture.detectChanges();
    },
    logout() {
      const button = root.querySelector<HTMLButtonElement>('header button[aria-label="Déconnexion"]');
      expect(button?.disabled).toBe(false);
      button!.click();
      fixture.detectChanges();
    },
    click(label: string) {
      const button = [...root.querySelectorAll('button')].find((item) => item.textContent?.trim() === label);
      expect(button).toBeDefined();
      expect(button!.disabled).toBe(false);
      button!.click();
      fixture.detectChanges();
    },
    submit(values: Record<string, string>) {
      const inputs = Object.entries(values).map(([id, value]) => {
        const input = root.querySelector<HTMLInputElement>('#' + id)!;
        input.value = value;
        return input;
      });
      const form = inputs[0].form!;
      expect(form.checkValidity()).toBe(true);
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      fixture.detectChanges();
    },
    async update() {
      // Laisser finir les promesses des stores et les outputs avant de stabiliser la vue.
      await new Promise(resolve => setTimeout(resolve, 0));
      await fixture.whenStable();
      fixture.detectChanges();
    },
  };
}

test('l’accueil public s’affiche au démarrage et le bouton de la barre ouvre la connexion', () => {
  const ui = workspace();
  expect(ui.root.querySelector('h2')?.textContent).toBe('Bienvenue dans Dev Workspace');
  expect(ui.root.querySelector('#auth-email')).toBeNull();

  ui.openLogin();
  expect(ui.root.querySelector('h2')?.textContent).toBe('Connexion');
  expect(ui.root.querySelector('#auth-email')).not.toBeNull();

  ui.click('Accueil');
  expect(ui.root.querySelector('h2')?.textContent).toBe('Bienvenue dans Dev Workspace');
  ui.click('Se connecter');
  expect(ui.root.querySelector('#auth-email')).not.toBeNull();
  ui.http.verify();
});

test('le menu applique et mémorise les quatre langues sans réinitialiser le formulaire', async () => {
  const ui = workspace();
  ui.openLogin();
  const email = ui.root.querySelector<HTMLInputElement>('#auth-email')!;
  email.value = 'member@example.test';

  const choices = [
    ['en', 'Home', 'Email address'],
    ['de', 'Startseite', 'E-Mail-Adresse'],
    ['fr', 'Accueil', 'Adresse e-mail'],
    ['nl', 'Startpagina', 'E-mailadres'],
  ];

  let languages = await ui.openMenu('.language-toggle');
  for (const [language, home, emailLabel] of choices) {
    const option = [...languages].find(item => item.lang === language)!;
    option.click();
    await ui.update();

    languages = await ui.openMenu('.language-toggle');
    expect([...languages].find(item => item.lang === language)?.getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.lang).toBe(language);
    expect(ui.root.querySelector('nav button')?.getAttribute('aria-label')).toBe(home);
    expect(ui.root.querySelector('label[for="auth-email"] mat-label')?.textContent).toBe(emailLabel);
    expect(email.value).toBe('member@example.test');
  }
  ui.http.verify();

  TestBed.resetTestingModule();
  const restored = workspace();
  expect(restored.root.querySelector('h2')?.textContent).toBe('Welkom bij Dev Workspace');
});

test('la demande de récupération ouvre la saisie du code et ramène à la connexion après réinitialisation', async () => {
  const ui = workspace();
  ui.openLogin();
  ui.click('Mot de passe oublié');
  ui.submit({ 'forgot-email': 'member@example.test' });
  ui.http.expectOne('/api/auth/forgot-password').flush(null, { status: 202, statusText: 'Accepted' });
  await ui.update();

  expect(ui.root.textContent).toContain('Si un compte correspond');
  const token = 'a'.repeat(64);
  const password = 'nouvelle phrase de passe';
  ui.submit({ 'mail-code': token, 'reset-password': password });
  const reset = ui.http.expectOne('/api/auth/reset-password');
  expect(reset.request.body).toEqual({ token, password });
  reset.flush(null, { status: 204, statusText: 'No Content' });
  await ui.update();

  expect(ui.root.querySelector('h2')?.textContent).toBe('Connexion');
  expect(ui.root.textContent).toContain('Mot de passe réinitialisé.');
  ui.http.verify();
});

test('la confirmation 2FA masque la clé et impose une nouvelle connexion', async () => {
  const ui = workspace();
  ui.openLogin();
  ui.submit({ 'auth-email': 'member@example.test', 'auth-password': 'phrase de passe locale' });
  ui.http.expectOne('/api/auth/login').flush({ accessToken: 'access', refreshToken: 'refresh' });
  await ui.update();
  ui.click('Sécurité du compte');

  ui.submit({ 'totp-password': 'phrase de passe locale' });
  ui.http.expectOne('/api/auth/2fa/start').flush({
    uri: 'otpauth://totp/dev-workspace:member?secret=JBSWY3DPEHPK3PXP',
    enrollment: 'challenge',
  });
  await ui.update();
  expect(ui.root.textContent).toContain('JBSWY3DPEHPK3PXP');

  ui.submit({ 'enrollment-code': '012345' });
  const confirmation = ui.http.expectOne('/api/auth/2fa/confirm');
  expect(confirmation.request.body).toEqual({ enrollment: 'challenge', code: '012345' });
  confirmation.flush(null, { status: 204, statusText: 'No Content' });
  await ui.update();

  expect(ui.api.token()).toBeNull();
  expect(ui.root.textContent).toContain('2FA activée');
  expect(ui.root.textContent).not.toContain('JBSWY3DPEHPK3PXP');
  expect(ui.root.querySelector('#auth-code')).not.toBeNull();
  ui.http.verify();
});

test('la connexion restaure la couleur du compte et la sélection est enregistrée pour ce compte', async () => {
  const ui = workspace();
  const layout = ui.root.querySelector<HTMLElement>('workspace-layout')!;
  const guestColor = layout.dataset['themeColor'];
  const credentials = { 'auth-email': 'member@example.test', 'auth-password': 'phrase de passe locale' };
  ui.openLogin();
  ui.submit(credentials);
  ui.http.expectOne('/api/auth/login').flush({ accessToken: 'access', themeColor: 'purple' });
  await ui.update();

  expect(layout.dataset['themeColor']).toBe('purple');
  let options = await ui.openMenu('.color-toggle');
  expect(options[3].getAttribute('aria-checked')).toBe('true');
  expect(options[3].querySelector('mat-icon[fonticon="check"]')).not.toBeNull();

  options[1].click();
  const rejected = ui.http.expectOne({ method: 'PUT', url: '/api/me/theme-color' });
  rejected.flush(null, { status: 500, statusText: 'Server Error' });
  await ui.update();
  expect(layout.dataset['themeColor']).toBe('purple');
  expect(ui.root.querySelector('[role="alert"]')?.textContent).toContain('couleur du thème');

  options = await ui.openMenu('.color-toggle');
  options[1].click();
  const save = ui.http.expectOne({ method: 'PUT', url: '/api/me/theme-color' });
  expect(save.request.body).toEqual({ themeColor: 'green' });
  expect(save.request.headers.get('Authorization')).toBe('Bearer access');
  save.flush(null, { status: 204, statusText: 'No Content' });
  await ui.update();
  expect(layout.dataset['themeColor']).toBe('green');
  options = await ui.openMenu('.color-toggle');
  expect(options[1].getAttribute('aria-checked')).toBe('true');

  ui.logout();
  expect(ui.root.querySelector('h2')?.textContent).toBe('Bienvenue dans Dev Workspace');
  expect(layout.dataset['themeColor']).toBe(guestColor);
  ui.openLogin();
  ui.submit({ ...credentials, 'auth-email': 'other@example.test' });
  ui.http.expectOne('/api/auth/login').flush({ accessToken: 'other-access' });
  await ui.update();
  expect(layout.dataset['themeColor']).toBe('blue');
  ui.http.verify();
});

test('la validation de l’adresse et le cycle de vie d’une clé sont accessibles depuis les réglages', async () => {
  const ui = workspace();
  ui.openLogin();
  ui.submit({ 'auth-email': 'member@example.test', 'auth-password': 'phrase de passe locale' });
  ui.http.expectOne('/api/auth/login').flush({ accessToken: 'access', refreshToken: 'refresh' });
  await ui.update();
  ui.click('Sécurité du compte');

  ui.click('Envoyer un code');
  const sent = ui.http.expectOne('/api/auth/account-validation/request');
  expect(sent.request.headers.get('Authorization')).toBe('Bearer access');
  sent.flush(null, { status: 202, statusText: 'Accepted' });
  await ui.update();

  ui.submit({ 'validation-code': 'b'.repeat(64) });
  const validation = ui.http.expectOne('/api/auth/account-validation/confirm');
  expect(validation.request.headers.has('Authorization')).toBe(false);
  validation.flush(null, { status: 204, statusText: 'No Content' });
  await ui.update();
  expect(ui.root.textContent).toContain('Adresse validée.');

  const id = '5750663e-c3d6-4cf3-9bc5-58ad631232d8';
  const key = 'dw_example';
  const expiresAt = '2027-01-01T12:00:00Z';
  ui.click('Créer une clé');
  ui.http.expectOne({ method: 'POST', url: '/api/auth/api-keys' }).flush({ id, key, expiresAt });
  // The key list resource keeps Angular unstable until the GET completes.
  await vi.waitFor(() => {
    TestBed.tick();
    ui.http.expectOne({ method: 'GET', url: '/api/auth/api-keys' }).flush([{ uuid: id, expiresAt }]);
  });
  await ui.update();
  expect(ui.root.textContent).toContain(key);

  ui.click('Révoquer');
  ui.http.expectOne({ method: 'DELETE', url: '/api/auth/api-keys/' + id })
    .flush(null, { status: 204, statusText: 'No Content' });
  await ui.update();
  expect(ui.root.textContent).not.toContain(key);
  expect(ui.root.textContent).toContain('Aucune clé active.');
  ui.http.verify();
});

test('le tableau de bord est réservé à la session et la déconnexion efface sa disposition', async () => {
  const ui = workspace();
  expect(ui.root.textContent).not.toContain('Tableau de bord');
  ui.openLogin();
  ui.submit({ 'auth-email': 'member@example.test', 'auth-password': 'phrase de passe locale' });
  ui.http.expectOne('/api/auth/login').flush({ accessToken: 'access', refreshToken: 'refresh' });
  await ui.update();
  expect(ui.root.querySelector('header button[aria-label="Se connecter"]')).toBeNull();
  expect(ui.root.querySelector('nav button[aria-label="Déconnexion"]')).toBeNull();
  ui.click('Tableau de bord');
  expect(ui.root.querySelector('nav [aria-current]')?.textContent).toContain('Tableau de bord');
  localStorage.setItem('dashboardLayout', JSON.stringify({ version: 1, items: [], mobileOrder: [] }));
  ui.logout();
  await ui.update();
  expect(ui.root.querySelector('header button[aria-label="Se connecter"]')).not.toBeNull();
  expect(ui.root.querySelector('header button[aria-label="Déconnexion"]')).toBeNull();
  expect(ui.root.querySelector('lib-dashboard')).toBeNull();
  expect(localStorage.getItem('dashboardLayout')).toBeNull();
  ui.http.verify();
});

test('axe vérifie l’accueil et le formulaire de connexion', async () => {
  const ui = workspace();
  await ui.update();
  await expectAccessible(ui.root);
  ui.openLogin();
  await ui.update();
  await expectAccessible(ui.root);
  ui.http.verify();
});
