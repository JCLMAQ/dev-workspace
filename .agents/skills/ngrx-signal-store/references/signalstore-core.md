# SignalStore Core

## Creating a Store

```ts
import { signalStore, withState } from '@ngrx/signals';
import { Book } from './book';

type BookSearchState = {
  books: Book[];
  isLoading: boolean;
  filter: { query: string; order: 'asc' | 'desc' };
};

const initialState: BookSearchState = {
  books: [],
  isLoading: false,
  filter: { query: '', order: 'asc' },
};

export const BookSearchStore = signalStore(withState(initialState));
```

Auto-generated signals: `books: Signal<Book[]>`, `isLoading: Signal<boolean>`, `filter: DeepSignal<...>`, `filter.query: Signal<string>`, `filter.order: Signal<'asc' | 'desc'>`.

### withState with Factory (Injection Context)

```ts
const BOOK_SEARCH_STATE = new InjectionToken<BookSearchState>('BookSearchState', {
  factory: () => initialState,
});

const BookSearchStore = signalStore(withState(() => inject(BOOK_SEARCH_STATE)));
```

## Providing and Injecting

### Component-level (local state)

```ts
@Component({
  providers: [BookSearchStore],
})
export class BookSearch {
  readonly store = inject(BookSearchStore);
}
```

### Root-level (global state)

```ts
export const BookSearchStore = signalStore({ providedIn: 'root' }, withState(initialState));
```

## withComputed

```ts
export const BookSearchStore = signalStore(
  withState(initialState),
  withComputed(({ books, filter }) => ({
    booksCount: computed(() => books().length),
    // Auto-wrapped in computed:
    sortedBooks: () => {
      const direction = filter.order() === 'asc' ? 1 : -1;
      return books().toSorted((a, b) => direction * a.title.localeCompare(b.title));
    },
  })),
);
```

## withMethods

```ts
export const BookSearchStore = signalStore(
  withState(initialState),
  withComputed(/* ... */),
  withMethods((store) => ({
    updateQuery(query: string): void {
      patchState(store, (state) => ({
        filter: { ...state.filter, query },
      }));
    },
    updateOrder(order: 'asc' | 'desc'): void {
      patchState(store, (state) => ({
        filter: { ...state.filter, order },
      }));
    },
  })),
);
```

## Protected State

By default, state is protected from external modifications. Disable with:

```ts
export const BookSearchStore = signalStore({ protectedState: false }, withState(initialState));
```

## Async Side Effects with Methods

```ts
export const BookSearchStore = signalStore(
  withState(initialState),
  withComputed(/* ... */),
  withMethods((store, booksService = inject(BooksService)) => ({
    async loadAll(): Promise<void> {
      patchState(store, { isLoading: true });
      const books = await booksService.getAll();
      patchState(store, { books, isLoading: false });
    },
  })),
);
```

## Reactive Store Methods (rxMethod)

```ts
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { tapResponse } from '@ngrx/operators';

export const BookSearchStore = signalStore(
  withState(initialState),
  withComputed(/* ... */),
  withMethods((store, booksService = inject(BooksService)) => ({
    loadByQuery: rxMethod<string>(
      pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap(() => patchState(store, { isLoading: true })),
        switchMap((query) => {
          return booksService.getByQuery(query).pipe(
            tapResponse({
              next: (books) => patchState(store, { books, isLoading: false }),
              error: (err) => {
                patchState(store, { isLoading: false });
                console.error(err);
              },
            }),
          );
        }),
      ),
    ),
  })),
);
```

## withProps (Custom Store Properties)

### Exposing Observables

```ts
import { toObservable } from '@angular/core/rxjs-interop';

export const BooksStore = signalStore(
  withState<BooksState>({ books: [], isLoading: false }),
  withProps(({ isLoading }) => ({
    isLoading$: toObservable(isLoading),
  })),
);
```

### Grouping Dependencies

```ts
export const BooksStore = signalStore(
  withState<BooksState>({ books: [], isLoading: false }),
  withProps(() => ({
    booksService: inject(BooksService),
    logger: inject(Logger),
  })),
  withMethods(({ booksService, logger, ...store }) => ({
    async loadBooks(): Promise<void> {
      logger.debug('Loading books...');
      patchState(store, { isLoading: true });
      const books = await booksService.getAll();
      patchState(store, { books, isLoading: false });
    },
  })),
  withHooks({
    onInit({ logger }) {
      logger.debug('BooksStore initialized');
    },
  }),
);
```

## withLinkedState

### Implicit Linking (computation function)

```ts
import { patchState, signalStore, withLinkedState, withMethods, withState } from '@ngrx/signals';

export const OptionsStore = signalStore(
  withState({ options: [1, 2, 3] }),
  withLinkedState(({ options }) => ({
    selectedOption: () => options()[0] ?? undefined,
  })),
  withMethods((store) => ({
    setOptions(options: number[]): void {
      patchState(store, { options });
    },
    setSelectedOption(selectedOption: number): void {
      patchState(store, { selectedOption });
    },
  })),
);
```

When `options` changes, `selectedOption` automatically resets to the first element. Manual updates via `patchState` are also supported.

### Explicit Linking (WritableSignal / linkedSignal)

```ts
import { linkedSignal } from '@angular/core';

export const OptionsStore = signalStore(
  withState({ options: [] as Option[] }),
  withLinkedState(({ options }) => ({
    selectedOption: linkedSignal<Option[], Option>({
      source: options,
      computation: (newOptions, previous) => {
        const option = newOptions.find((o) => o.id === previous?.value.id);
        return option ?? newOptions[0];
      },
    }),
  })),
);
```

## Complete Example with Component

```ts
// book-search-store.ts
export const BookSearchStore = signalStore(
  withState(initialState),
  withComputed(({ books, filter }) => ({
    booksCount: computed(() => books().length),
    sortedBooks: computed(() => {
      const direction = filter.order() === 'asc' ? 1 : -1;
      return books().toSorted((a, b) => direction * a.title.localeCompare(b.title));
    }),
  })),
  withMethods((store, booksService = inject(BooksService)) => ({
    updateQuery(query: string): void {
      patchState(store, (state) => ({ filter: { ...state.filter, query } }));
    },
    updateOrder(order: 'asc' | 'desc'): void {
      patchState(store, (state) => ({ filter: { ...state.filter, order } }));
    },
    loadByQuery: rxMethod<string>(
      pipe(
        debounceTime(300),
        distinctUntilChanged(),
        tap(() => patchState(store, { isLoading: true })),
        switchMap((query) => {
          return booksService.getByQuery(query).pipe(
            tapResponse({
              next: (books) => patchState(store, { books }),
              error: console.error,
              finalize: () => patchState(store, { isLoading: false }),
            }),
          );
        }),
      ),
    ),
  })),
);

// book-search.ts
@Component({
  imports: [BookFilter, BookList],
  template: `
    <h1>Books ({{ store.booksCount() }})</h1>
    <ngrx-book-filter
      [query]="store.filter.query()"
      [order]="store.filter.order()"
      (queryChange)="store.updateQuery($event)"
      (orderChange)="store.updateOrder($event)"
    />
    <ngrx-book-list [books]="store.sortedBooks()" [isLoading]="store.isLoading()" />
  `,
  providers: [BookSearchStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookSearch {
  readonly store = inject(BookSearchStore);

  constructor() {
    const query = this.store.filter.query;
    this.store.loadByQuery(query);
  }
}
```
