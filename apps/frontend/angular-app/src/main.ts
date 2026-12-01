import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { RestApi } from '../../../../libs/frontend/data-access/src/rest/api';
import { Workspace } from '../../../../libs/frontend/features/src/workspace';

const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(RestApi).token();
  if (token && (request.url === '/graphql' || request.url.startsWith('/api/'))) {
    return next(request.clone({ setHeaders: { Authorization: 'Bearer ' + token } }));
  }
  return next(request);
};

bootstrapApplication(Workspace, {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideApollo(() => ({
      link: inject(HttpLink).create({ uri: '/graphql' }),
      cache: new InMemoryCache(),
    })),
  ],
}).catch(console.error);
