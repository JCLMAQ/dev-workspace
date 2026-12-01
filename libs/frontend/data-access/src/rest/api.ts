import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import type { Credentials, ProjectSummary, Session } from '../../../../shared/types/src';

@Injectable({ providedIn: 'root' })
export class RestApi {
  private readonly http = inject(HttpClient);
  private readonly session = signal<string | null>(null);
  readonly token = this.session.asReadonly();

  authenticate(mode: 'login' | 'register', credentials: Credentials) {
    return this.http.post<Session>('/api/auth/' + mode, credentials).pipe(
      tap(({ accessToken }) => this.session.set(accessToken)),
    );
  }

  projects() {
    return this.http.get<ProjectSummary[]>('/api/projects');
  }

  signOut() {
    this.session.set(null);
  }
}
