import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { authInterceptor } from '@workspace/frontend-data-access/rest/auth-interceptor';
import { Workspace } from '@workspace/frontend-features/workspace';

bootstrapApplication(Workspace, {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideApollo(() => ({
      link: inject(HttpLink).create({ uri: '/graphql' }),
      cache: new InMemoryCache(),
    })),
  ],
}).catch(console.error);
