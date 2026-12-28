import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject, isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { InMemoryCache } from '@apollo/client';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { authInterceptor } from '@workspace/frontend-data-access/rest/auth-interceptor';
import { Workspace } from '@workspace/frontend-features/workspace';

if (isDevMode() && window.opener) {
  void import('./theme-preview').then(({ listenForThemePreview }) => listenForThemePreview(window));
}

bootstrapApplication(Workspace, {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideApollo(() => ({
      link: inject(HttpLink).create({ uri: '/graphql' }),
      cache: new InMemoryCache(),
    })),
  ],
}).catch(console.error);
