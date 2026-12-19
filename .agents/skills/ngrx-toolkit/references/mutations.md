# ngrx-toolkit: Mutations

Package: `@ngrx-toolkit/core`

Resources handle reads (GET); mutations handle writes (POST/PUT/DELETE).

## withMutations

```ts
import { httpMutation, rxMutation, withMutations } from '@ngrx-toolkit/core';
```

For each mutation (e.g., `increment`), the store receives:

- `increment(params)` - method returning `Promise<MutationResult<T>>`
- `incrementIsPending` - Signal
- `incrementStatus` - Signal (`'idle' | 'pending' | 'error' | 'success'`)
- `incrementError` - Signal
- `incrementValue` - Signal

## rxMutation

Observable-based mutations:

```ts
import { rxMutation } from '@ngrx-toolkit/core';

rxMutation({
  operation: (params: Params) => someObservable(params),
  onSuccess: (result) => {
    /* handle success */
  },
  onError: (error) => {
    /* handle error */
  },
  operator: concatOp, // default: concatOp
});
```

## httpMutation

HTTP-based mutations:

### Simple Form

```ts
import { httpMutation } from '@ngrx-toolkit/core';

const simpleSaveUser = httpMutation({
  request: (userData: AddUserEntry) => ({
    url: 'api/users',
    body: userData,
  }),
  parse: Boolean,
});
```

### Full Form

```ts
httpMutation({
  request: (p: Params) => ({
    url: `https://httpbin.org/post`,
    method: 'POST',
    body: { counter: p.value },
    headers: { 'Content-Type': 'application/json' },
  }),
  parse: (res) => res as CounterResponse,
  onSuccess: (response: CounterResponse) => {
    console.log('Saved:', response);
  },
  onError: (error) => {
    console.error('Failed:', error);
  },
});
```

## Flattening Operators

```ts
import { concatOp, exhaustOp, mergeOp, switchOp } from '@ngrx-toolkit/core';

rxMutation({ operation: ..., operator: mergeOp })
httpMutation({ request: ..., operator: switchOp })
```

## Complete Store Example

```ts
import {
  concatOp,
  httpMutation,
  rxMutation,
  withMutations,
} from '@ngrx-toolkit/core';
import { patchState, signalStore, withState } from '@ngrx/signals';

export type Params = { value: number };
export type CounterResponse = { json: { counter: number } };

export const CounterStore = signalStore(
  { providedIn: 'root' },
  withState({
    counter: 0,
    lastResponse: undefined as unknown | undefined,
  }),
  withMutations((store) => ({
    increment: rxMutation({
      operation: (params: Params) => calcSum(store.counter(), params.value),
      onSuccess: (result: number) => {
        patchState(store, { counter: result });
      },
      onError: (error) => {
        console.error('Error occurred:', error);
      },
    }),
    saveToServer: httpMutation({
      request: (_: void) => ({
        url: 'https://httpbin.org/post',
        method: 'POST',
        body: { counter: store.counter() },
      }),
      parse: (res) => res as CounterResponse,
      onSuccess: (response) => {
        patchState(store, { lastResponse: response.json });
      },
      onError: (error) => {
        console.error('Failed to send counter:', error);
      },
    }),
  })),
);
```

## Component Usage

```ts
@Component({...})
export class CounterMutation {
  private store = inject(CounterStore);

  protected counter = this.store.counter;
  protected error = this.store.incrementError;
  protected isPending = this.store.incrementIsPending;
  protected status = this.store.incrementStatus;
  protected saveError = this.store.saveToServerError;
  protected saveIsPending = this.store.saveToServerIsPending;

  increment() { this.store.increment({ value: 1 }); }
  async saveToServer() { await this.store.saveToServer(); }
}
```

## Independent Usage (Outside Store)

```ts
@Component({...})
class CounterMutation {
  private increment = rxMutation({...});
  private saveToServer = httpMutation({...});
}
```

## Promise Return & Result Handling

```ts
const result = await this.saveUser({ value: 17 });
if (result.status === 'success') {
  console.log('Success:', result.value);
} else if (result.status === 'error') {
  console.log('Failed:', result.error);
} else {
  console.log('Operation aborted');
}
```
