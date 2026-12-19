# ngrx-toolkit: withRedux

Package: `@ngrx-toolkit/core`

**Deprecation Note:** Consider migrating to `@ngrx/signals/events` (experimental since v19.2).

## Complete Example

```ts
import { withRedux, payload, noPayload, updateState } from '@ngrx-toolkit/core';
import { signalStore, withState } from '@ngrx/signals';
import { inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { switchMap, tap } from 'rxjs';

export const FlightStore = signalStore(
  { providedIn: 'root' },
  withState({ flights: [] as Flight[] }),
  withRedux({
    actions: {
      public: {
        load: payload<{ from: string; to: string }>(),
      },
      private: {
        loaded: payload<{ flights: Flight[] }>(),
      },
    },
    reducer(actions, on) {
      on(actions.loaded, (state, { flights }) => {
        updateState(state, 'flights loaded', { flights });
      });
    },
    effects(actions, create) {
      const httpClient = inject(HttpClient);
      return {
        load$: create(actions.load).pipe(
          switchMap(({ from, to }) =>
            httpClient.get<Flight[]>('https://demo.angulararchitects.io/api/flight', {
              params: new HttpParams().set('from', from).set('to', to),
            }),
          ),
          tap((flights) => actions.loaded({ flights })),
        ),
      };
    },
  }),
);
```

## Action Helpers

```ts
import { payload, noPayload } from '@ngrx-toolkit/core';

payload<{ from: string; to: string }>(); // typed action payload
noPayload; // action without payload
```

## Modular Architecture (createReducer / createEffects)

```ts
import {
  withRedux,
  createReducer,
  createEffects,
  payload,
  noPayload,
  updateState,
} from '@ngrx-toolkit/core';

interface FlightState {
  flights: Flight[];
  effect1: boolean;
  effect2: boolean;
}

const initialState: FlightState = {
  flights: [],
  effect1: false,
  effect2: false,
};

const actions = {
  init: noPayload,
  updateEffect1: payload<{ value: boolean }>(),
  updateEffect2: payload<{ value: boolean }>(),
};

const reducer = createReducer<FlightState, typeof actions>((actions, on) => {
  on(actions.updateEffect1, (state, { value }) => {
    updateState(state, 'update effect 1', { effect1: value });
  });
  on(actions.updateEffect2, (state, { value }) => {
    updateState(state, 'update effect 2', { effect2: value });
  });
});

const effects = createEffects(actions, (actions, create) => {
  return {
    init1$: create(actions.init).pipe(map(() => actions.updateEffect1({ value: true }))),
    init2$: create(actions.init).pipe(map(() => actions.updateEffect2({ value: true }))),
  };
});

signalStore(withState(initialState), withRedux({ actions, effects, reducer }));
```
