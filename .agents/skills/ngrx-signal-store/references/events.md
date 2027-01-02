# Events Plugin (@ngrx/signals/events)

Event-based state management for advanced scenarios involving inter-store coordination or decoupled architecture.

## Defining Events

### Single Events

```ts
import { type } from '@ngrx/signals';
import { event } from '@ngrx/signals/events';

export const opened = event('[Book Search Page] Opened');
export const queryChanged = event('[Book Search Page] Query Changed', type<string>());
```

### Event Groups

```ts
import { type } from '@ngrx/signals';
import { eventGroup } from '@ngrx/signals/events';

export const bookSearchEvents = eventGroup({
  source: 'Book Search Page',
  events: {
    opened: type<void>(),
    queryChanged: type<string>(),
  },
});

export const booksApiEvents = eventGroup({
  source: 'Books API',
  events: {
    loadedSuccess: type<Book[]>(),
    loadedFailure: type<string>(),
  },
});
```

Best practice: use `[Source] EventName` pattern.

## State Transitions (withReducer)

```ts
import { signalStore, withState } from '@ngrx/signals';
import { on, withReducer } from '@ngrx/signals/events';

type State = { query: string; books: Book[]; isLoading: boolean };

export const BookSearchStore = signalStore(
  withState<State>({ query: '', books: [], isLoading: false }),
  withReducer(
    on(bookSearchEvents.opened, () => ({ isLoading: true })),
    on(bookSearchEvents.queryChanged, ({ payload: query }) => ({
      query,
      isLoading: true,
    })),
    on(booksApiEvents.loadedSuccess, ({ payload: books }) => ({
      books,
      isLoading: false,
    })),
    on(booksApiEvents.loadedFailure, () => ({ isLoading: false })),
  ),
);
```

Case reducers can return partial state, updater functions, or arrays of both:

```ts
on(incrementBoth, () => [incrementFirst(), incrementSecond()]);
```

## Event Handlers (withEventHandlers)

### Named Handlers (Object)

```ts
import { switchMap, tap } from 'rxjs';
import { Events, withEventHandlers } from '@ngrx/signals/events';
import { mapResponse } from '@ngrx/operators';

export const BookSearchStore = signalStore(
  // ... other features
  withEventHandlers((store, events = inject(Events), booksService = inject(BooksService)) => ({
    loadBooksByQuery$: events.on(bookSearchEvents.opened, bookSearchEvents.queryChanged).pipe(
      switchMap(() =>
        booksService.getByQuery(store.query()).pipe(
          mapResponse({
            next: (books) => booksApiEvents.loadedSuccess(books),
            error: (error: { message: string }) => booksApiEvents.loadedFailure(error.message),
          }),
        ),
      ),
    ),
    logError$: events
      .on(booksApiEvents.loadedFailure)
      .pipe(tap(({ payload }) => console.error(payload))),
  })),
);
```

### Array Handlers (any Observable source)

```ts
withEventHandlers((store, booksService = inject(BooksService)) => [
  timer(0, 30_000).pipe(
    exhaustMap(() =>
      booksService.getAll().pipe(
        mapResponse({
          next: (books) => booksApiEvents.loadedSuccess(books),
          error: (error: { message: string }) => booksApiEvents.loadedFailure(error.message),
        }),
      ),
    ),
  ),
]);
```

### ReducerEvents Service

For custom state transitions where `withReducer` is not sufficient:

```ts
import { ReducerEvents, withEventHandlers } from '@ngrx/signals/events';

export const CounterStore = signalStore(
  withState({ count: 0 }),
  withEventHandlers((store, events = inject(ReducerEvents)) => [
    events
      .on(counterPageEvents.increment)
      .pipe(tap(() => patchState(store, { count: store.count() + 1 }))),
  ]),
);
```

## Dispatching Events

### Using Dispatcher

```ts
import { Dispatcher } from '@ngrx/signals/events';

export class BookSearch {
  readonly dispatcher = inject(Dispatcher);

  constructor() {
    this.dispatcher.dispatch(bookSearchEvents.opened());
  }

  changeQuery(query: string): void {
    this.dispatcher.dispatch(bookSearchEvents.queryChanged(query));
  }
}
```

### Using injectDispatch (Recommended)

```ts
import { injectDispatch } from '@ngrx/signals/events';

export class BookSearch {
  readonly dispatch = injectDispatch(bookSearchEvents);
  readonly store = inject(BookSearchStore);

  constructor() {
    this.dispatch.opened();
  }
}
```

## Scoped Events

Create local scope with `provideDispatcher()`:

```ts
import { provideDispatcher } from '@ngrx/signals/events';

@Component({
  providers: [provideDispatcher(), BookSearchStore],
})
export class BookSearch {
  readonly dispatch = injectDispatch(bookSearchEvents);

  constructor() {
    this.dispatch.opened(); // local scope (default: 'self')
  }

  changeQuery(query: string): void {
    this.dispatch({ scope: 'parent' }).queryChanged(query);
  }

  triggerRefresh(): void {
    this.dispatch({ scope: 'global' }).refreshTriggered();
  }
}
```

Scopes: `self` (default, local only), `parent` (forward to parent), `global` (forward to root).

### Scoped Events in Event Handlers

```ts
import { mapToScope, toScope } from '@ngrx/signals/events';

withEventHandlers((store, events = inject(Events), booksService = inject(BooksService)) => ({
  loadBooksByQuery$: events.on(bookSearchEvents.queryChanged).pipe(
    switchMap(({ payload: query }) =>
      booksService.getByQuery(query).pipe(
        mapResponse({
          next: (books) => booksApiEvents.loadedSuccess(books),
          error: (error: { message: string }) => [
            booksApiEvents.loadedFailure(error.message),
            toScope('global'),
          ],
        }),
      ),
    ),
  ),
  loadBookById$: events.on(bookSearchEvents.bookSelected).pipe(
    exhaustMap(({ payload: bookId }) =>
      booksService.getById(bookId).pipe(
        mapResponse({
          next: (book) => booksApiEvents.loadedByIdSuccess(book),
          error: (error: { message: string }) => booksApiEvents.loadedByIdFailure(error.message),
        }),
        mapToScope('parent'),
      ),
    ),
  ),
}));
```
