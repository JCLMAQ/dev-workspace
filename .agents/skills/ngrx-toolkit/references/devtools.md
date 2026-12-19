# ngrx-toolkit: withDevtools

Package: `@ngrx-toolkit/core`

## Basic Usage

```ts
import { withDevtools } from '@ngrx-toolkit/core';

export const FlightStore = signalStore(
  { providedIn: 'root' },
  withDevtools('flights'),
  withState({ flights: [] as Flight[] }),
);
```

## updateState (Named Actions for DevTools)

Wrapper around `patchState()` that sends an action name to DevTools:

```ts
import { updateState } from '@ngrx-toolkit/core';

updateState(this.store, 'update loading', { loading: false });
```

## renameDevtoolsName

Dynamically rename store instances in DevTools:

```ts
import { renameDevtoolsName } from '@ngrx-toolkit/core';

renameDevtoolsName(this.#todoDetailStore, `todo-${this.todo().id}`);
```

## DevTools Features

### withGlitchTracking()

Tracks all state changes including intermediary updates suppressed by Angular's glitch-free mechanism:

```ts
withDevtools('flights', withGlitchTracking());
```

### withDisabledNameIndices()

Disables automatic store name indexing; throws if multiple instances exist:

```ts
withDevtools('flights', withDisabledNameIndices());
```

### withMapper()

Maps state before sending to DevTools (e.g., masking sensitive data):

```ts
withDevtools(
  'user',
  withMapper((state) => ({ ...state, enteredPassword: '***' })),
);
```

### withTrackedReducer()

Tracks state changes within the events plugin (requires `withGlitchTracking()`):

```ts
withDevtools('flights', withGlitchTracking(), withTrackedReducer());
```

## Production Tree-Shaking

Use `withDevtoolsStub` in production via `fileReplacements` in angular.json:

```ts
// devtools.ts (dev)
export { withDevtools } from '@ngrx-toolkit/core';

// devtools.prod.ts (prod)
export { withDevtoolsStub as withDevtools } from '@ngrx-toolkit/core';
```

## Global Config

```ts
import { provideDevtoolsConfig } from '@ngrx-toolkit/core';

export const appConfig: ApplicationConfig = {
  providers: [provideDevtoolsConfig({ name: 'MyApp' })],
};
```
