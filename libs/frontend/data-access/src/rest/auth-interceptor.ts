import { HttpErrorResponse, HttpResponse, type HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, of, switchMap, throwError } from 'rxjs';
import { PUBLIC_IAM_REQUEST, RestApi } from './api';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const graphql = request.url === '/graphql';
  if (request.context.get(PUBLIC_IAM_REQUEST) || (!graphql && !request.url.startsWith('/api/'))) {
    return next(request);
  }

  const auth = inject(RestApi);
  const token = auth.token();
  if (!token) return next(request);
  const generation = auth.sessionGeneration();
  const send = (accessToken: string) => next(request.clone({
    setHeaders: { Authorization: 'Bearer ' + accessToken },
  }));

  if (isExpiring(token)) return auth.refreshSession(token, generation).pipe(switchMap(send));

  // IAM operations can return 401 for a wrong password or TOTP, even with a valid session.
  const canRetry = !request.url.startsWith('/api/auth/');
  if (!canRetry) return send(token);

  const refresh = () => auth.refreshSession(token, generation).pipe(switchMap(send));
  return send(token).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && error.status === 401) return of(null);
      return throwError(() => error);
    }),
    switchMap((event) => {
      if (event === null || (graphql && event instanceof HttpResponse && isGraphqlUnauthorized(event.body))) {
        return refresh();
      }
      return of(event);
    }),
  );
};

function isExpiring(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return typeof exp === 'number' && exp * 1000 <= Date.now() + 15_000;
  } catch {
    return false;
  }
}

function isGraphqlUnauthorized(body: unknown): boolean {
  if (!body || typeof body !== 'object') return false;
  const { data, errors } = body as {
    data?: Record<string, unknown> | null;
    errors?: Array<{ extensions?: { code?: string } }>;
  };
  return Array.isArray(errors) && errors.length > 0 &&
    errors.every((error) => error?.extensions?.code === 'UNAUTHENTICATED') &&
    Object.values(data ?? {}).every((value) => value === null);
}
