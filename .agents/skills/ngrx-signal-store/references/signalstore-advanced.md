# SignalStore Advanced Features

## Private Store Members

Use `_` prefix for private state slices, properties, and methods:

```ts
export const CounterStore = signalStore(
  withState({
    count1: 0,
    _count2: 0, // private state
  }),
  withComputed(({ count1, _count2 }) => ({
    _doubleCount1: computed(() => count1() * 2), // private computed
    doubleCount2: computed(() => _count2() * 2),
  })),
  withProps(({ count2, _doubleCount1 }) => ({
    _count2$: toObservable(count2), // private property
    doubleCount1$: toObservable(_doubleCount1),
  })),
  withMethods((store) => ({
    increment1(): void {
      patchState(store, { count1: store.count1() + 1 });
    },
    _increment2(): void {
      // private method
      patchState(store, { _count2: store._count2() + 1 });
    },
  })),
);
```

Private members are accessible inside the store but produce compile errors when accessed from outside.

## Lifecycle Hooks (withHooks)

### Signature 1: Object

```ts
export const CounterStore = signalStore(
  withState({ count: 0 }),
  withMethods((store) => ({
    increment(): void {
      patchState(store, (state) => ({ count: state.count + 1 }));
    },
  })),
  withHooks({
    onInit(store) {
      interval(2_000)
        .pipe(takeUntilDestroyed())
        .subscribe(() => store.increment());
    },
    onDestroy(store) {
      console.log('count on destroy', store.count());
    },
  }),
);
```

`onInit` runs in injection context (can use `takeUntilDestroyed`, `inject`, etc.).

### Signature 2: Factory Function

```ts
export const CounterStore = signalStore(
  /* ... */
  withHooks((store) => {
    const logger = inject(Logger);
    let interval = 0;

    return {
      onInit() {
        interval = setInterval(() => store.increment(), 2_000);
      },
      onDestroy() {
        logger.info('count on destroy', store.count());
        clearInterval(interval);
      },
    };
  }),
);
```

## State Tracking

### getState with effect

```ts
export const CounterStore = signalStore(
  withState({ count: 0 }),
  withMethods((store) => ({
    increment(): void {
      patchState(store, { count: store.count() + 1 });
    },
  })),
  withHooks({
    onInit(store) {
      effect(() => {
        const state = getState(store);
        console.log('counter state', state);
      });
    },
  }),
);
```

Due to glitch-free behavior, multiple changes in the same tick result in a single effect execution with the final state.

### watchState (Synchronous Tracking)

```ts
import { getState, watchState } from '@ngrx/signals';

withHooks({
  onInit(store) {
    watchState(store, (state) => {
      console.log('[watchState] counter state', state);
    }); // logs for EVERY state change

    effect(() => {
      console.log('[effect] counter state', getState(store));
    }); // logs only final value per tick

    store.increment();
    store.increment();
    // watchState logs 3 times (init + 2 increments)
    // effect logs once (final value)
  },
});
```

### Manual Cleanup

```ts
const { destroy } = watchState(store, console.log);
setTimeout(() => destroy(), 5_000);
```

### Outside Injection Context

```ts
watchState(this.store, console.log, { injector: this.#injector });
```

## Custom Store Features (signalStoreFeature)

### Basic Custom Feature

```ts
import { signalStoreFeature, withComputed, withState } from '@ngrx/signals';

export type RequestStatus = 'idle' | 'pending' | 'fulfilled' | { error: string };

export function withRequestStatus() {
  return signalStoreFeature(
    withState<{ requestStatus: RequestStatus }>({ requestStatus: 'idle' }),
    withComputed(({ requestStatus }) => ({
      isPending: computed(() => requestStatus() === 'pending'),
      isFulfilled: computed(() => requestStatus() === 'fulfilled'),
      error: computed(() => {
        const status = requestStatus();
        return typeof status === 'object' ? status.error : null;
      }),
    })),
  );
}

// Standalone state updaters (recommended for tree-shaking)
export function setPending(): { requestStatus: RequestStatus } {
  return { requestStatus: 'pending' };
}
export function setFulfilled(): { requestStatus: RequestStatus } {
  return { requestStatus: 'fulfilled' };
}
export function setError(error: string): { requestStatus: RequestStatus } {
  return { requestStatus: { error } };
}
```

Usage:

```ts
export const BooksStore = signalStore(
  withEntities<Book>(),
  withRequestStatus(),
  withMethods((store, booksService = inject(BooksService)) => ({
    async loadAll() {
      patchState(store, setPending());
      const books = await booksService.getAll();
      patchState(store, setAllEntities(books), setFulfilled());
    },
  })),
);
```

### Feature with Input Constraints

```ts
import { EntityState } from '@ngrx/signals/entities';

export function withSelectedEntity<Entity>() {
  return signalStoreFeature(
    { state: type<EntityState<Entity>>() },
    withState<{ selectedEntityId: EntityId | null }>({ selectedEntityId: null }),
    withComputed(({ entityMap, selectedEntityId }) => ({
      selectedEntity: computed(() => {
        const selectedId = selectedEntityId();
        return selectedId ? entityMap()[selectedId] : null;
      }),
    })),
  );
}

// Store must have EntityState for this to compile:
export const BooksStore = signalStore(withEntities<Book>(), withSelectedEntity());
```

### Props and Methods as Input

```ts
export function withBaz<Foo extends string | number>() {
  return signalStoreFeature(
    {
      props: type<{ foo: Signal<Foo> }>(),
      methods: type<{ bar(foo: number): void }>(),
    },
    withMethods((store) => ({
      baz(): void {
        const foo = store.foo();
        store.bar(typeof foo === 'number' ? foo : Number(foo));
      },
    })),
  );
}
```

### withFeature (Alternative to Input Constraints)

```ts
export function withBooksFilter(books: Signal<Book[]>) {
  return signalStoreFeature(
    withState({ query: '' }),
    withComputed(({ query }) => ({
      filteredBooks: computed(() => books().filter((b) => b.name.includes(query()))),
    })),
    withMethods((store) => ({
      setQuery(query: string): void {
        patchState(store, { query });
      },
    })),
  );
}

export const BooksStore = signalStore(
  withEntities<Book>(),
  withFeature(({ entities }) => withBooksFilter(entities)),
);
```

### TypeScript Fix: Multiple Custom Features with Static Input

Add unused generic to prevent compilation errors:

```ts
function withZ<_>() {
  return signalStoreFeature({ state: type<{ x: number }>() }, withState({ z: 10 }));
}

function withW<_>() {
  return signalStoreFeature({ state: type<{ y: number }>() }, withState({ w: 100 }));
}

const Store = signalStore(withState({ x: 10, y: 100 }), withZ(), withW()); // OK
```

### Logger Feature Example

```ts
export function withLogger(name: string) {
  return signalStoreFeature(
    withHooks({
      onInit(store) {
        effect(() => {
          const state = getState(store);
          console.log(`${name} state changed`, state);
        });
      },
    }),
  );
}
```
