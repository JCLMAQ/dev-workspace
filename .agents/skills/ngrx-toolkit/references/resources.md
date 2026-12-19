# ngrx-toolkit: withResource & withEntityResources

Package: `@ngrx-toolkit/core`

## withResource

Integrates Angular's Resource API with SignalStore.

### Single Resource

```ts
import { withResource } from '@ngrx-toolkit/core';

const UserStore = signalStore(
  withState({ userId: undefined as number | undefined }),
  withResource(({ userId }) =>
    httpResource<User>(() => (userId === undefined ? undefined : `/users/${userId}`)),
  ),
);

const userStore = new UserStore();
userStore.value(); // User | undefined
userStore.status(); // ResourceStatus
userStore.error(); // unknown
userStore.hasValue(); // boolean (type guard)
userStore.isLoading(); // boolean
userStore._reload(); // trigger reload
```

### Multiple Named Resources

```ts
withResource(({ userId }) => ({
  list: httpResource<User[]>(() => '/users', { defaultValue: [] }),
  detail: httpResource<User>(() => (userId === undefined ? undefined : `/users/${userId}`)),
}));

// Access: userStore.listValue(), userStore.detailValue()
// Reload: userStore._listReload(), userStore._detailReload()
```

### Error Handling Options

```ts
// "undefined value" (default): sets value to undefined on error
withResource(factory, { errorHandling: 'undefined value' });

// "previous value": retains last successful value
withResource(factory, { errorHandling: 'previous value' });

// "native": default Angular behavior
withResource(factory, { errorHandling: 'native' });
```

### mapToResource

Convert named resources back to `Resource<T>`:

```ts
import { mapToResource } from '@ngrx-toolkit/core';

const userResource = mapToResource(store, 'user');
userResource satisfies Resource<User[]>;
```

## withEntityResources

Integrates array-based Resources into Entity-style state.

### Unnamed Resource

```ts
import { withEntityResources } from '@ngrx-toolkit/core';

type Todo = { id: number; title: string; completed: boolean };

const Store = signalStore(
  { providedIn: 'root' },
  withEntityResources(() =>
    resource({
      loader: () => Promise.resolve([] as Todo[]),
      defaultValue: [],
    }),
  ),
);

const store = TestBed.inject(Store);
store.status(); // 'idle' | 'loading' | 'resolved' | 'error' | 'local'
store.value(); // Todo[]
store.ids(); // EntityId[]
store.entityMap(); // Record<EntityId, Todo>
store.entities(); // Todo[]

// Entity updaters work:
patchState(store, addEntity({ id: 1, title: 'X', completed: false }));
```

### Named Resources

```ts
const Store = signalStore(
  { providedIn: 'root' },
  withEntityResources(() => ({
    todos: resource({
      loader: () => Promise.resolve([] as Todo[]),
      defaultValue: [],
    }),
    projects: resource({
      loader: () => Promise.resolve([] as { id: number; name: string }[]),
      defaultValue: [],
    }),
  })),
);

store.todosValue();
store.todosIds();
store.todosEntityMap();
store.todosEntities();

patchState(store, addEntity({ id: 2, title: 'Y', completed: true }, { collection: 'todos' }));
```

### Key Characteristics

- No effects employed; uses linked signals for synchronization
- Entity updaters modify the entity view; resource value is source of truth
- Resources must resolve to arrays with `id` field
- Use `defaultValue: []` for consistent empty state
- Marked as `@Experimental`
