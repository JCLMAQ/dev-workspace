# SignalState

Lightweight utility for managing signal-based state in components, services, or standalone functions.

## Creating a SignalState

```ts
import { signalState } from '@ngrx/signals';
import { User } from './user';

type UserState = { user: User; isAdmin: boolean };

const userState = signalState<UserState>({
  user: { firstName: 'Eric', lastName: 'Clapton' },
  isAdmin: false,
});
```

The state type must be a record/object literal. `signalState` returns an extended read-only signal.

```ts
import { computed, effect } from '@angular/core';

const userStateStr = computed(() => JSON.stringify(userState()));
effect(() => console.log('userState', userState()));
```

### Auto-generated Signals

```ts
const user = userState.user; // type: DeepSignal<User>
const isAdmin = userState.isAdmin; // type: Signal<boolean>

console.log(user()); // { firstName: 'Eric', lastName: 'Clapton' }
console.log(isAdmin()); // false
```

Object properties produce `DeepSignal` with nested signal access:

```ts
const firstName = user.firstName; // type: Signal<string>
const lastName = user.lastName; // type: Signal<string>
```

Deeply nested signals are generated lazily on first access.

## Updating State with patchState

```ts
import { patchState } from '@ngrx/signals';

// Partial state object
patchState(userState, { isAdmin: true });

// Partial state updater
patchState(userState, (state) => ({
  user: { ...state.user, firstName: 'Jimi' },
}));

// Sequence of partial states and/or updaters
patchState(userState, { isAdmin: false }, (state) => ({
  user: { ...state.user, lastName: 'Hendrix' },
}));
```

Updaters must perform state updates immutably.

## Custom State Updaters

```ts
import { PartialStateUpdater } from '@ngrx/signals';

function setFirstName(firstName: string): PartialStateUpdater<{ user: User }> {
  return (state) => ({ user: { ...state.user, firstName } });
}

const setAdmin = () => ({ isAdmin: true });

patchState(userState, setFirstName('Stevie'), setAdmin());
```

## In a Component

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { signalState, patchState } from '@ngrx/signals';

@Component({
  selector: 'ngrx-counter',
  template: `
    <p>Count: {{ state.count() }}</p>
    <button (click)="increment()">Increment</button>
    <button (click)="decrement()">Decrement</button>
    <button (click)="reset()">Reset</button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Counter {
  readonly state = signalState({ count: 0 });

  increment(): void {
    patchState(this.state, (state) => ({ count: state.count + 1 }));
  }

  decrement(): void {
    patchState(this.state, (state) => ({ count: state.count - 1 }));
  }

  reset(): void {
    patchState(this.state, { count: 0 });
  }
}
```

## In a Service

```ts
import { inject, Injectable } from '@angular/core';
import { exhaustMap, pipe, tap } from 'rxjs';
import { signalState, patchState } from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';
import { BooksService } from './books-service';
import { Book } from './book';

type BookListState = { books: Book[]; isLoading: boolean };

const initialState: BookListState = { books: [], isLoading: false };

@Injectable()
export class BookListStore {
  readonly #booksService = inject(BooksService);
  readonly #state = signalState(initialState);

  readonly books = this.#state.books;
  readonly isLoading = this.#state.isLoading;

  readonly loadBooks = rxMethod<void>(
    pipe(
      tap(() => patchState(this.#state, { isLoading: true })),
      exhaustMap(() => {
        return this.#booksService.getAll().pipe(
          tapResponse({
            next: (books) => patchState(this.#state, { books }),
            error: console.error,
            finalize: () => patchState(this.#state, { isLoading: false }),
          }),
        );
      }),
    ),
  );
}
```
