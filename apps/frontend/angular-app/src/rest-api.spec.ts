import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { expect, test } from 'vitest';
import { RestApi } from '../../../../libs/frontend/data-access/src/rest/api';

test('mémorise le jeton de connexion puis l’efface à la déconnexion', () => {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const api = TestBed.inject(RestApi);
  const http = TestBed.inject(HttpTestingController);
  const credentials = { email: 'member@example.test', password: 'phrase de passe locale' };

  api.authenticate('login', credentials).subscribe();
  const request = http.expectOne({ method: 'POST', url: '/api/auth/login' });
  expect(request.request.body).toEqual(credentials);
  request.flush({ accessToken: 'test-token' });
  expect(api.token()).toBe('test-token');

  api.signOut();
  expect(api.token()).toBeNull();
  http.verify();
});
