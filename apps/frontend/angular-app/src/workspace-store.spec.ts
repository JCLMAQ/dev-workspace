import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { expect, test, vi } from 'vitest';
import { ProjectsApi } from '@workspace/frontend-data-access/graphql/api';
import { WorkspaceStore } from '@workspace/frontend-features/workspace.store';

function setup() {
  const api = {
    create: vi.fn((name: string) => of({ name })),
    list: vi.fn(() => of({ data: { projects: [
      { id: 8, name: 'Projet', owner: { id: 1, email: 'member@example.test' } },
    ] } })),
  };
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), WorkspaceStore,
      { provide: ProjectsApi, useValue: api }],
  });
  return { api, store: TestBed.inject(WorkspaceStore), http: TestBed.inject(HttpTestingController) };
}

test('une double soumission ne crée qu’un projet et invalide le résumé REST', async () => {
  const { api, store, http } = setup();
  const summary = store.loadRest();
  TestBed.tick();
  http.expectOne('/api/projects').flush([]);
  await summary;
  expect(store.restProjects()).toEqual([]);

  const mutation = new Subject<{ name: string }>();
  api.create.mockReturnValue(mutation);
  const first = store.create('Projet');
  expect(store.busy()).toBe(true);
  expect(await store.create('Projet')).toBe(false);
  mutation.next({ name: 'Projet' });
  expect(await first).toBe(true);
  expect(api.create).toHaveBeenCalledExactlyOnceWith('Projet');
  expect(store.restProjects()).toBeNull();
  expect(store.projects().map(project => project.id)).toEqual([8]);
  expect(store.busy()).toBe(false);
  http.verify();
});

test('la création reste acquise si le rafraîchissement échoue', async () => {
  const { api, store } = setup();
  api.list.mockReturnValue(throwError(() => new Error('offline')));
  expect(await store.create('Projet')).toBe(true);
  expect(store.error()).toBe('operationFailed');
  expect(store.busy()).toBe(false);
});

test('une session expirée efface les projets et présente la connexion', async () => {
  const { api, store } = setup();
  await store.onAuthenticated();
  expect(store.projects()).toHaveLength(1);
  api.create.mockReturnValue(throwError(() => ({ errors: [{ extensions: { code: 'UNAUTHENTICATED' } }] })));
  expect(await store.create('Projet')).toBe(false);
  expect(store.guestView()).toBe('login');
  expect(store.projects()).toEqual([]);
  expect(store.error()).toBe('sessionExpired');
});

test('une réponse tardive ne restaure pas les projets après déconnexion', async () => {
  const { store, http } = setup();
  const request = store.loadRest();
  TestBed.tick();
  const pending = http.expectOne('/api/projects');
  store.signOut();
  TestBed.tick();
  expect(pending.cancelled).toBe(true);
  expect(await request).toBe(false);
  expect(store.restProjects()).toBeNull();
  expect(store.busy()).toBe(false);
  http.verify();
});

test('une erreur de relecture conserve les projets de la session courante', async () => {
  const { api, store } = setup();
  expect(await store.onAuthenticated()).toBe(true);
  api.list.mockReturnValue(throwError(() => new Error('offline')));
  expect(await store.create('Projet')).toBe(true);
  expect(store.projects().map(project => project.id)).toEqual([8]);
  expect(store.error()).toBe('operationFailed');
});

test('une création tardive ne recharge pas les projets de la session suivante', async () => {
  const { api, store } = setup();
  const response = new Subject<{ name: string }>();
  api.create.mockReturnValue(response);
  const old = store.create('Ancien');
  store.signOut();
  await store.onAuthenticated();
  response.next({ name: 'Ancien' });
  expect(await old).toBe(false);
  expect(api.list).toHaveBeenCalledTimes(1);
  expect(store.projects()).toHaveLength(1);
  expect(store.error()).toBe('');
});

test('une lecture REST non autorisée ferme la session', async () => {
  const { store, http } = setup();
  await store.onAuthenticated();
  const request = store.loadRest();
  TestBed.tick();
  http.expectOne('/api/projects').flush(null, { status: 401, statusText: 'Unauthorized' });
  expect(await request).toBe(false);
  expect(store.projects()).toEqual([]);
  expect(store.error()).toBe('sessionExpired');
  http.verify();
});

test('une erreur de création après déconnexion ne modifie pas la vue publique', async () => {
  const { api, store } = setup();
  const response = new Subject<{ name: string }>();
  api.create.mockReturnValue(response);
  const old = store.create('Ancien');
  store.signOut();
  response.error(new Error('offline'));
  expect(await old).toBe(false);
  expect(store.error()).toBe('');
  expect(store.guestView()).toBe('home');
});
