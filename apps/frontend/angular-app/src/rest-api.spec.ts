import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { authInterceptor } from '@workspace/frontend-data-access/rest/auth-interceptor';
import { RestApi } from '@workspace/frontend-data-access/rest/api';

const credentials = { email: 'member@example.test', password: 'phrase de passe locale' };

let api: RestApi;
let http: HttpTestingController;

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
  });
  api = TestBed.inject(RestApi);
  http = TestBed.inject(HttpTestingController);
});

afterEach(() => http.verify());

function authenticate(accessToken = 'test-token', refreshToken = 'refresh-1') {
  api.authenticate('login', credentials, '012345').subscribe();
  const request = http.expectOne({ method: 'POST', url: '/api/auth/login' });
  expect(request.request.body).toEqual({ ...credentials, code: '012345' });
  expect(request.request.headers.has('Authorization')).toBe(false);
  request.flush({ accessToken, refreshToken });
}

test('mémorise le jeton de connexion puis l’efface à la déconnexion', () => {
  authenticate();
  expect(api.token()).toBe('test-token');
  api.signOut();
  expect(api.token()).toBeNull();
});

test('renouvelle une seule fois après deux réponses REST 401 simultanées', () => {
  authenticate();
  const receive = vi.fn();
  api.projects().subscribe(receive);
  api.projects().subscribe(receive);

  const requests = http.match('/api/projects');
  expect(requests).toHaveLength(2);
  for (const request of requests) {
    expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
    request.flush({}, { status: 401, statusText: 'Unauthorized' });
  }

  const refresh = http.expectOne('/api/auth/refresh-tokens');
  expect(refresh.request.body).toEqual({ refreshToken: 'refresh-1' });
  expect(refresh.request.headers.has('Authorization')).toBe(false);
  refresh.flush({ accessToken: 'new-token', refreshToken: 'refresh-2' });

  const retries = http.match('/api/projects');
  expect(retries).toHaveLength(2);
  for (const retry of retries) {
    expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
    retry.flush([]);
  }
  expect(receive).toHaveBeenCalledTimes(2);
});

test('renouvelle avant une requête GraphQL si le JWT est sur le point d’expirer', () => {
  const expiry = Math.floor(Date.now() / 1000) + 10;
  authenticate('header.' + btoa(JSON.stringify({ exp: expiry })) + '.signature');
  TestBed.inject(HttpClient).post('/graphql', { query: '{ projects { id } }' }).subscribe();

  http.expectNone('/graphql');
  http.expectOne('/api/auth/refresh-tokens').flush({ accessToken: 'new-token', refreshToken: 'refresh-2' });
  const graphql = http.expectOne('/graphql');
  expect(graphql.request.headers.get('Authorization')).toBe('Bearer new-token');
  graphql.flush({ data: { projects: [] } });
});

test('relance GraphQL après une erreur UNAUTHENTICATED dans une réponse HTTP 200', () => {
  authenticate();
  const receive = vi.fn();
  TestBed.inject(HttpClient).post('/graphql', { query: '{ projects { id } }' }).subscribe(receive);
  http.expectOne('/graphql').flush({
    data: null, errors: [{ extensions: { code: 'UNAUTHENTICATED' } }],
  });

  http.expectOne('/api/auth/refresh-tokens').flush({ accessToken: 'new-token', refreshToken: 'refresh-2' });
  const retry = http.expectOne('/graphql');
  expect(retry.request.headers.get('Authorization')).toBe('Bearer new-token');
  retry.flush({ data: { projects: [] } });
  expect(receive).toHaveBeenCalledOnce();
});

test('une rotation tardive ne restaure pas une session déconnectée', () => {
  authenticate();
  const error = vi.fn();
  api.projects().subscribe({ error });
  http.expectOne('/api/projects').flush({}, { status: 401, statusText: 'Unauthorized' });
  const refresh = http.expectOne('/api/auth/refresh-tokens');

  api.signOut();
  refresh.flush({ accessToken: 'late-token', refreshToken: 'late-refresh' });

  expect(api.token()).toBeNull();
  expect(error).toHaveBeenCalledOnce();
  http.expectNone('/api/projects');
});

test('une erreur de mot de passe pendant l’enrôlement conserve la session', () => {
  authenticate();
  const error = vi.fn();
  api.startTotp('mot de passe invalide').subscribe({ error });
  const request = http.expectOne('/api/auth/2fa/start');
  expect(request.request.headers.get('Authorization')).toBe('Bearer test-token');
  request.flush({}, { status: 401, statusText: 'Unauthorized' });

  expect(error).toHaveBeenCalledOnce();
  expect(api.token()).toBe('test-token');
  http.expectNone('/api/auth/refresh-tokens');
});

test('les opérations publiques ne transmettent pas le jeton d’accès', () => {
  authenticate();
  api.forgotPassword(credentials.email).subscribe();
  const request = http.expectOne('/api/auth/forgot-password');
  expect(request.request.body).toEqual({ email: credentials.email });
  expect(request.request.headers.has('Authorization')).toBe(false);
  request.flush(null, { status: 202, statusText: 'Accepted' });
});
