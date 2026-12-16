import { HttpClient, HttpContext, HttpContextToken, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { catchError, finalize, map, of, shareReplay, tap, throwError, type Observable } from 'rxjs';
import type { Credentials, ProjectSummary, Session, ThemeColor } from '@workspace/shared-types';

export const PUBLIC_IAM_REQUEST = new HttpContextToken(() => false);

export interface TotpEnrollment {
  uri: string;
  enrollment: string;
}

export interface ApiKeySummary {
  uuid: string;
  createdAt: string;
  expiresAt: string;
}

export interface CreatedApiKey {
  id: string;
  key: string;
  expiresAt: string;
}

@Injectable({ providedIn: 'root' })
export class RestApi {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(null);
  private readonly generation = signal(0);
  private refreshInFlight?: Observable<string>;

  readonly token = computed(() => this.session()?.accessToken ?? null);
  readonly accountThemeColor = computed(() => {
    const session = this.session();
    return session ? session.themeColor ?? 'blue' : null;
  });
  readonly sessionGeneration = this.generation.asReadonly();

  authenticate(mode: 'login' | 'register', credentials: Credentials, code?: string) {
    const body = mode === 'login' && code ? { ...credentials, code } : credentials;
    return this.publicPost<Session>(mode, body).pipe(
      tap((session) => {
        this.signOut();
        this.session.set(session);
      }),
    );
  }

  refreshSession(sentToken: string, generation: number): Observable<string> {
    const current = this.session();
    if (!current || generation !== this.generation()) return throwError(() => sessionExpired());
    if (current.accessToken !== sentToken) return of(current.accessToken);
    if (this.refreshInFlight) return this.refreshInFlight;
    if (!current.refreshToken) {
      this.signOut();
      return throwError(() => sessionExpired());
    }

    const request = this.publicPost<Session>('refresh-tokens', { refreshToken: current.refreshToken }).pipe(
      map((session) => {
        if (generation !== this.generation()) throw sessionExpired();
        this.session.update((currentSession) => ({ ...session, themeColor: currentSession?.themeColor }));
        return session.accessToken;
      }),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401 && generation === this.generation()) {
          this.signOut();
        }
        return throwError(() => error);
      }),
      finalize(() => {
        if (this.refreshInFlight === request) this.refreshInFlight = undefined;
      }),
      // Once sent, a rotation must complete even if the initiating view is destroyed.
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.refreshInFlight = request;
    return request;
  }

  projects() {
    return this.http.get<ProjectSummary[]>('/api/projects');
  }

  saveThemeColor(themeColor: ThemeColor) {
    const generation = this.generation();
    return this.http.put<void>('/api/me/theme-color', { themeColor }).pipe(
      tap(() => {
        if (generation === this.generation()) {
          this.session.update((session) => session && { ...session, themeColor });
        }
      }),
    );
  }

  forgotPassword(email: string) {
    return this.publicPost<void>('forgot-password', { email });
  }

  resetPassword(token: string, password: string) {
    return this.publicPost<void>('reset-password', { token, password });
  }

  requestValidation() {
    return this.http.post<void>('/api/auth/account-validation/request', {});
  }

  validateAccount(token: string) {
    return this.publicPost<void>('account-validation/confirm', { token });
  }

  startTotp(password: string) {
    return this.http.post<TotpEnrollment>('/api/auth/2fa/start', { password });
  }

  confirmTotp(enrollment: string, code: string) {
    return this.http.post<void>('/api/auth/2fa/confirm', { enrollment, code });
  }

  apiKeys() {
    return this.http.get<ApiKeySummary[]>('/api/auth/api-keys');
  }

  createApiKey() {
    return this.http.post<CreatedApiKey>('/api/auth/api-keys', {});
  }

  revokeApiKey(id: string) {
    return this.http.delete<void>('/api/auth/api-keys/' + encodeURIComponent(id));
  }

  signOut() {
    this.generation.update((value) => value + 1);
    this.refreshInFlight = undefined;
    this.session.set(null);
  }

  private publicPost<T>(path: string, body: object) {
    return this.http.post<T>('/api/auth/' + path, body, {
      context: new HttpContext().set(PUBLIC_IAM_REQUEST, true),
    });
  }
}

function sessionExpired() {
  return new HttpErrorResponse({ status: 401, statusText: 'Session expirée' });
}
